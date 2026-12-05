package app_test

import (
	"bufio"
	"bytes"
	"context"
	"encoding/json"
	"errors"
	"io"
	"net/http"
	"net/http/httptest"
	"os"
	"strings"
	"sync"
	"testing"
	"time"

	"mela/internal/app"
	"mela/internal/auth"
	"mela/internal/platform/store"
	"mela/internal/platform/store/postgres/pgtest"
	"mela/internal/seed"
)

func TestMain(m *testing.M) {
	auth.PasswordIterations = 1000 // keep tests fast; production uses the OWASP value
	os.Exit(m.Run())
}

const vercel = "https://emye-blond.vercel.app"

type fakeSender struct {
	mu   sync.Mutex
	sent []string
}

func (f *fakeSender) Send(to, subject, body string) error {
	f.mu.Lock()
	defer f.mu.Unlock()
	f.sent = append(f.sent, to+"|"+subject)
	return nil
}

type env struct {
	t      *testing.T
	st     store.Store
	srv    *httptest.Server
	sender *fakeSender
}

// forEachStore runs fn against the in-memory store and, when MELA_TEST_DATABASE_URL is
// set, against PostgreSQL.
func forEachStore(t *testing.T, opts app.Options, fn func(e *env)) {
	stores := map[string]func(t *testing.T) store.Store{
		"memory": func(t *testing.T) store.Store {
			m, err := store.OpenMemory("")
			if err != nil {
				t.Fatal(err)
			}
			return m
		},
		"postgres": func(t *testing.T) store.Store { return pgtest.New(t) },
	}
	for _, name := range []string{"memory", "postgres"} {
		t.Run(name, func(t *testing.T) {
			st := stores[name](t)
			if err := seed.Apply(context.Background(), st, seed.Options{}); err != nil {
				t.Fatal(err)
			}
			e := newEnv(t, st, opts)
			fn(e)
		})
	}
}

func newEnv(t *testing.T, st store.Store, opts app.Options) *env {
	sender := &fakeSender{}
	if opts.AllowedOrigins == nil {
		opts.AllowedOrigins = []string{vercel}
	}
	opts.Sender = sender
	srv := httptest.NewServer(app.New(st, opts))
	t.Cleanup(srv.Close)
	return &env{t: t, st: st, srv: srv, sender: sender}
}

type resp struct {
	status int
	header http.Header
	body   []byte
}

func (r resp) json(v any) {
	_ = json.Unmarshal(r.body, v)
}

func (r resp) errMsg() string {
	var e struct {
		Error string `json:"error"`
	}
	r.json(&e)
	return e.Error
}

func (e *env) do(method, path, token string, body any, headers ...string) resp {
	e.t.Helper()
	var rd io.Reader
	switch b := body.(type) {
	case nil:
	case string:
		rd = strings.NewReader(b)
	default:
		buf, _ := json.Marshal(b)
		rd = bytes.NewReader(buf)
	}
	req, err := http.NewRequest(method, e.srv.URL+path, rd)
	if err != nil {
		e.t.Fatal(err)
	}
	if body != nil {
		req.Header.Set("Content-Type", "application/json")
	}
	if token != "" {
		req.Header.Set("Authorization", "Bearer "+token)
	}
	for i := 0; i+1 < len(headers); i += 2 {
		req.Header.Set(headers[i], headers[i+1])
	}
	res, err := http.DefaultClient.Do(req)
	if err != nil {
		e.t.Fatal(err)
	}
	defer res.Body.Close()
	b, _ := io.ReadAll(res.Body)
	return resp{res.StatusCode, res.Header, b}
}

func (e *env) want(r resp, status int) resp {
	e.t.Helper()
	if r.status != status {
		e.t.Fatalf("status = %d, want %d; body: %s", r.status, status, r.body)
	}
	return r
}

func (e *env) survivor() string {
	e.t.Helper()
	var out struct{ Token string }
	e.want(e.do("POST", "/api/auth/anonymous", "", nil), 201).json(&out)
	if len(out.Token) != 64 {
		e.t.Fatalf("token %q", out.Token)
	}
	return out.Token
}

func (e *env) staff(username string) string {
	e.t.Helper()
	var out struct{ Token string }
	e.want(e.do("POST", "/api/staff/login", "", map[string]string{"username": username, "password": seed.DefaultDemoPassword}), 200).json(&out)
	return out.Token
}

func TestHealth(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		r := e.want(e.do("GET", "/api/health", "", nil), 200)
		if !strings.Contains(string(r.body), `"database":"ok"`) {
			t.Fatalf("health = %s", r.body)
		}
		e.want(e.do("GET", "/api/nope", "", nil), 404)
		if r.header.Get("X-Content-Type-Options") != "nosniff" || r.header.Get("Cache-Control") != "no-store" {
			t.Fatalf("missing security/cache headers: %v", r.header)
		}
	})
}

func TestAnonymousAccountAndProfile(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		tok := e.survivor()
		var p map[string]any
		e.want(e.do("GET", "/api/profile", tok, nil), 200).json(&p)
		if p["nickname"] != "" || p["email"] != "" || p["emailNotifications"] != false {
			t.Fatalf("new profile = %v", p)
		}
		bad := e.want(e.do("POST", "/api/profile", tok, map[string]any{"nickname": "Sena", "email": "not-an-email"}), 400)
		if bad.errMsg() != "valid email is required" {
			t.Fatalf("error = %q", bad.errMsg())
		}
		e.want(e.do("POST", "/api/profile", tok, map[string]any{"nickname": "S", "email": "a@b.co"}), 400)
		e.want(e.do("POST", "/api/profile", tok, map[string]any{"nickname": "  Sena   T ", "email": " Sena@Example.com ", "emailNotifications": true}), 200)
		e.want(e.do("GET", "/api/profile", tok, nil), 200).json(&p)
		if p["nickname"] != "Sena T" || p["email"] != "sena@example.com" || p["emailNotifications"] != true {
			t.Fatalf("saved profile = %v", p)
		}
		e.want(e.do("GET", "/api/profile", "", nil), 401)
		e.want(e.do("GET", "/api/profile", "not-a-real-token", nil), 401)
	})
}

func TestBadJSONDoesNotLeakInternals(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		tok := e.survivor()
		for _, body := range []string{`{"nickname":`, `{"unknownField": 1}`, `{"nickname": 5}`, `{} {}`} {
			r := e.want(e.do("POST", "/api/profile", tok, body), 400)
			if r.errMsg() != "invalid JSON body" {
				t.Fatalf("body %s -> error %q, want the generic message", body, r.errMsg())
			}
		}
		big := `{"nickname":"` + strings.Repeat("a", 70<<10) + `"}`
		e.want(e.do("POST", "/api/profile", tok, big), 413)
	})
}

func TestStaffLoginLogoutAndExpiry(t *testing.T) {
	forEachStore(t, app.Options{Auth: auth.Options{StaffTokenTTL: 300 * time.Millisecond}}, func(e *env) {
		e.want(e.do("POST", "/api/staff/login", "", map[string]string{"username": "therapist1", "password": "wrong"}), 401)
		unknown := e.want(e.do("POST", "/api/staff/login", "", map[string]string{"username": "nobody", "password": "x"}), 401)
		if unknown.errMsg() != "wrong username or password" {
			t.Fatalf("unknown user error %q must match the wrong-password error", unknown.errMsg())
		}

		r := e.want(e.do("POST", "/api/staff/login", "", map[string]string{"username": "therapist1", "password": seed.DefaultDemoPassword}), 200)
		if bytes.Contains(r.body, []byte("pbkdf2")) || bytes.Contains(r.body, []byte("assword")) {
			t.Fatalf("login response exposes the password hash: %s", r.body)
		}
		var login struct {
			Token string
			Staff store.Staff
		}
		r.json(&login)
		if login.Staff.Role != "therapist" {
			t.Fatalf("login = %s", r.body)
		}
		e.want(e.do("GET", "/api/staff/me", login.Token, nil), 200)
		e.want(e.do("POST", "/api/staff/logout", login.Token, nil), 200)
		e.want(e.do("GET", "/api/staff/me", login.Token, nil), 401)

		short := e.staff("therapist1")
		e.want(e.do("GET", "/api/staff/me", short, nil), 200)
		time.Sleep(400 * time.Millisecond)
		e.want(e.do("GET", "/api/staff/me", short, nil), 401)
	})
}

func TestLoginRateLimit(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		for range 10 {
			e.want(e.do("POST", "/api/staff/login", "", map[string]string{"username": "muslim1", "password": "guess"}), 401)
		}
		// Blocked now, even with the right password, and without checking it.
		r := e.want(e.do("POST", "/api/staff/login", "", map[string]string{"username": "muslim1", "password": seed.DefaultDemoPassword}), 429)
		if r.header.Get("Retry-After") == "" {
			t.Fatal("429 without Retry-After")
		}
		// Other accounts are not affected.
		e.staff("catholic1")
	})
}

func TestRoleChecks(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		survivor := e.survivor()
		therapist := e.staff("therapist1")
		partner := e.staff("onestop1")

		e.want(e.do("GET", "/api/staff/sessions", "", nil), 401)
		e.want(e.do("GET", "/api/staff/sessions", survivor, nil), 401) // survivor token is not a staff token
		e.want(e.do("GET", "/api/sessions/mine", therapist, nil), 401) // staff token is not a survivor token
		e.want(e.do("GET", "/api/staff/sessions", partner, nil), 403)  // partner is not a counsellor
		e.want(e.do("GET", "/api/staff/crisis", partner, nil), 403)    // crisis alerts: counsellors only
		e.want(e.do("POST", "/api/staff/notify", partner, map[string]string{"subject": "s", "body": "b"}), 403)
		e.want(e.do("GET", "/api/partner/reports", therapist, nil), 403) // reports: partners only
		e.want(e.do("GET", "/api/staff/sessions?status=bogus", therapist, nil), 400)
	})
}

func TestSessionFlow(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		her := e.survivor()
		other := e.survivor()
		e.want(e.do("POST", "/api/profile", her, map[string]any{"nickname": "Sena", "email": "sena@example.com"}), 200)

		e.want(e.do("POST", "/api/sessions", her, map[string]string{"counsellorType": "religious", "faithPath": "neutral", "mode": "chat"}), 400)
		e.want(e.do("POST", "/api/sessions", her, map[string]string{"counsellorType": "therapist", "faithPath": "neutral", "mode": "video"}), 400)
		var s store.Session
		e.want(e.do("POST", "/api/sessions", her, map[string]string{"counsellorType": "religious", "faithPath": "orthodox", "mode": "chat"}), 201).json(&s)
		if s.Nickname != "Sena" || s.Status != "waiting" {
			t.Fatalf("session = %+v", s)
		}
		var typed store.Session
		e.want(e.do("POST", "/api/sessions", other, map[string]string{"counsellorType": "therapist", "faithPath": "neutral", "mode": "chat", "nickname": "  River  "}), 201).json(&typed)
		if typed.Nickname != "River" {
			t.Fatalf("typed nickname = %q", typed.Nickname)
		}

		muslim := e.staff("muslim1")
		orthodox := e.staff("orthodox1")
		var list []store.Session
		e.want(e.do("GET", "/api/staff/sessions?status=waiting", muslim, nil), 200).json(&list)
		if len(list) != 0 {
			t.Fatalf("muslim leader sees %d sessions, want 0 (other faith path)", len(list))
		}
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/accept", muslim, nil), 409)
		e.want(e.do("GET", "/api/staff/sessions?status=waiting", orthodox, nil), 200).json(&list)
		if len(list) != 1 || list[0].ID != s.ID {
			t.Fatalf("orthodox leader sees %+v", list)
		}
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/accept", orthodox, nil), 200)
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/accept", orthodox, nil), 409) // already taken

		e.want(e.do("POST", "/api/sessions/"+s.ID+"/messages", her, map[string]string{"body": "hello"}), 201)
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/messages", orthodox, map[string]string{"body": "I am here"}), 201)
		e.want(e.do("POST", "/api/sessions/"+s.ID+"/messages", her, map[string]string{"kind": "signal", "body": `{"sdp":"x"}`}), 201)
		e.want(e.do("POST", "/api/sessions/"+s.ID+"/messages", her, map[string]string{"body": "   "}), 400)
		e.want(e.do("POST", "/api/sessions/"+s.ID+"/messages", her, map[string]string{"body": strings.Repeat("a", 17<<10)}), 413)
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/messages", muslim, map[string]string{"body": "intrude"}), 404)

		var msgs []store.Message
		e.want(e.do("GET", "/api/sessions/"+s.ID+"/messages", her, nil), 200).json(&msgs)
		if len(msgs) != 2 || msgs[0].Body != "hello" || msgs[1].From != "staff" {
			t.Fatalf("messages = %+v (signals must not be stored)", msgs)
		}
		e.want(e.do("GET", "/api/sessions/"+s.ID, other, nil), 404) // not hers
		e.want(e.do("GET", "/api/sessions/"+s.ID+"/messages", other, nil), 404)
		e.want(e.do("GET", "/api/staff/sessions/"+s.ID+"/messages", muslim, nil), 404)

		var mine []store.Session
		e.want(e.do("GET", "/api/sessions/mine", her, nil), 200).json(&mine)
		if len(mine) != 1 || mine[0].Status != "active" || mine[0].StaffName == "" {
			t.Fatalf("mine = %+v", mine)
		}
		if bytes.Contains(e.do("GET", "/api/sessions/mine", her, nil).body, []byte("survivorId")) {
			t.Fatal("session JSON exposes the survivor id")
		}

		e.want(e.do("POST", "/api/sessions/"+s.ID+"/close", other, nil), 404)
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/close", orthodox, nil), 200)
		e.want(e.do("POST", "/api/sessions/"+s.ID+"/messages", her, map[string]string{"body": "still there?"}), 404)
	})
}

func TestCrisisFlow(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		her := e.survivor()
		var status map[string]bool
		e.want(e.do("GET", "/api/crisis/status", "", nil), 200).json(&status)
		if status["counsellorOnline"] {
			t.Fatal("a counsellor is online before anyone signed in")
		}
		var offline struct {
			Alert            store.CrisisAlert
			CounsellorOnline bool
			Session          *store.Session
		}
		e.want(e.do("POST", "/api/crisis", her, nil), 201).json(&offline)
		if offline.Session != nil || offline.CounsellorOnline || offline.Alert.FollowUpDue.Sub(offline.Alert.CreatedAt) != 24*time.Hour {
			t.Fatalf("offline crisis = %+v", offline)
		}

		therapist := e.staff("therapist1")
		orthodox := e.staff("orthodox1")
		e.want(e.do("POST", "/api/staff/presence", therapist, map[string]bool{"online": true}), 200)
		e.want(e.do("GET", "/api/crisis/status", "", nil), 200).json(&status)
		if !status["counsellorOnline"] {
			t.Fatal("counsellorOnline false after the therapist went online")
		}

		normal := e.survivor()
		e.want(e.do("POST", "/api/sessions", normal, map[string]string{"counsellorType": "therapist", "faithPath": "neutral", "mode": "chat"}), 201)
		var online struct {
			Alert   store.CrisisAlert
			Session *store.Session
		}
		e.want(e.do("POST", "/api/crisis", her, nil), 201).json(&online)
		if online.Session == nil || online.Session.Priority != "crisis" || online.Alert.SessionID != online.Session.ID {
			t.Fatalf("online crisis = %+v", online)
		}
		var queue []store.Session
		e.want(e.do("GET", "/api/staff/sessions?status=waiting", therapist, nil), 200).json(&queue)
		if len(queue) != 2 || queue[0].Priority != "crisis" {
			t.Fatalf("queue = %+v, want the crisis session first", queue)
		}
		e.want(e.do("GET", "/api/staff/sessions?status=waiting", orthodox, nil), 200).json(&queue)
		if len(queue) != 0 {
			t.Fatalf("religious leader sees crisis sessions: %+v", queue)
		}

		e.want(e.do("POST", "/api/crisis/"+online.Alert.ID+"/safe", normal, nil), 404) // not hers
		e.want(e.do("POST", "/api/crisis/"+online.Alert.ID+"/safe", her, nil), 200)
		var alerts []store.CrisisAlert
		e.want(e.do("POST", "/api/staff/crisis/"+offline.Alert.ID+"/followed-up", therapist, nil), 200)
		e.want(e.do("POST", "/api/staff/crisis/nope/followed-up", therapist, nil), 404)
		e.want(e.do("GET", "/api/staff/crisis", therapist, nil), 200).json(&alerts)
		if len(alerts) != 2 || alerts[0].FollowedUpAt != nil || alerts[1].FollowedUpAt == nil || alerts[0].MarkedSafeAt == nil {
			t.Fatalf("alerts = %+v, want the open one first", alerts)
		}
	})
}

func TestReportFlow(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		// A second partner desk for another service, to check partners only see their own reports.
		if err := e.st.CreateStaff(context.Background(), store.Staff{ID: "st-legal-1", Username: "legal1", Role: store.RolePartner,
			ServiceID: "svc-legal-1", DisplayName: "Legal desk"}); err != nil {
			t.Fatal(err)
		}
		if err := seed.Apply(context.Background(), e.st, seed.Options{}); err != nil { // no hash yet: seed must not touch non-demo staff
			t.Fatal(err)
		}
		hash, _ := auth.HashPassword("legal-desk-password")
		if err := e.st.SetStaffPasswordHash(context.Background(), "st-legal-1", hash); err != nil {
			t.Fatal(err)
		}

		var services []store.Service
		e.want(e.do("GET", "/api/services", "", nil), 200).json(&services)
		if len(services) != 4 {
			t.Fatalf("services = %d", len(services))
		}

		her := e.survivor()
		consent := map[string]any{"given": true, "text": "I agree to share what I selected with this service only."}
		report := map[string]any{"serviceId": "svc-osc-1", "shared": map[string]string{"what": "synthetic"}, "contactPreference": "in_app", "consent": consent}

		e.want(e.do("POST", "/api/reports", her, map[string]any{"serviceId": "svc-osc-1", "contactPreference": "none", "consent": map[string]any{"given": false, "text": "x"}}), 400)
		e.want(e.do("POST", "/api/reports", her, map[string]any{"serviceId": "svc-osc-1", "contactPreference": "none", "consent": map[string]any{"given": true, "text": " "}}), 400)
		e.want(e.do("POST", "/api/reports", her, map[string]any{"serviceId": "svc-osc-1", "contactPreference": "sms", "consent": consent}), 400)
		e.want(e.do("POST", "/api/reports", her, map[string]any{"serviceId": "svc-nope", "contactPreference": "none", "consent": consent}), 400)
		var rep store.Report
		e.want(e.do("POST", "/api/reports", her, report), 201).json(&rep)

		osc := e.staff("onestop1")
		var legalLogin struct{ Token string }
		e.want(e.do("POST", "/api/staff/login", "", map[string]string{"username": "legal1", "password": "legal-desk-password"}), 200).json(&legalLogin)

		var inbox []store.Report
		e.want(e.do("GET", "/api/partner/reports", osc, nil), 200).json(&inbox)
		if len(inbox) != 1 || inbox[0].Shared["what"] != "synthetic" {
			t.Fatalf("osc inbox = %+v", inbox)
		}
		e.want(e.do("GET", "/api/partner/reports", legalLogin.Token, nil), 200).json(&inbox)
		if len(inbox) != 0 {
			t.Fatalf("another service sees the report: %+v", inbox)
		}
		e.want(e.do("POST", "/api/partner/reports/"+rep.ID+"/status", legalLogin.Token, map[string]string{"status": "received"}), 404)
		e.want(e.do("POST", "/api/partner/reports/"+rep.ID+"/status", osc, map[string]string{"status": "lost"}), 400)
		e.want(e.do("POST", "/api/partner/reports/"+rep.ID+"/status", osc, map[string]string{"status": "in_progress"}), 200)

		other := e.survivor()
		e.want(e.do("POST", "/api/reports/"+rep.ID+"/withdraw", other, nil), 404)
		var withdrawn store.Report
		e.want(e.do("POST", "/api/reports/"+rep.ID+"/withdraw", her, nil), 200).json(&withdrawn)
		if withdrawn.Status != "withdrawn" || len(withdrawn.Shared) != 0 {
			t.Fatalf("withdrawn = %+v", withdrawn)
		}
		e.want(e.do("GET", "/api/partner/reports", osc, nil), 200).json(&inbox)
		if len(inbox) != 1 || len(inbox[0].Shared) != 0 {
			t.Fatalf("partner still sees her details after withdraw: %+v", inbox)
		}
		e.want(e.do("POST", "/api/partner/reports/"+rep.ID+"/status", osc, map[string]string{"status": "closed"}), 404)

		var mine []store.Report
		e.want(e.do("GET", "/api/reports/mine", her, nil), 200).json(&mine)
		e.want(e.do("GET", "/api/reports/mine", other, nil), 200)
		if len(mine) != 1 || mine[0].Status != "withdrawn" {
			t.Fatalf("mine = %+v", mine)
		}
	})
}

func TestNotify(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		in, out := e.survivor(), e.survivor()
		e.want(e.do("POST", "/api/profile", in, map[string]any{"nickname": "Sena", "email": "sena@example.com", "emailNotifications": true}), 200)
		e.want(e.do("POST", "/api/profile", out, map[string]any{"nickname": "Abeba", "email": "abeba@example.com", "emailNotifications": false}), 200)
		therapist := e.staff("therapist1")
		e.want(e.do("POST", "/api/staff/notify", therapist, map[string]string{"subject": "Hi\r\nBcc: everyone@example.com", "body": "x"}), 400)
		e.want(e.do("POST", "/api/staff/notify", therapist, map[string]string{"subject": " ", "body": "x"}), 400)
		var res map[string]any
		e.want(e.do("POST", "/api/staff/notify", therapist, map[string]string{"subject": "New lesson available", "body": "A new lesson has been added."}), 200).json(&res)
		if res["sent"] != float64(1) || len(e.sender.sent) != 1 || e.sender.sent[0] != "sena@example.com|New lesson available" {
			t.Fatalf("notify = %v, sent %v", res, e.sender.sent)
		}
	})
}

func TestCORS(t *testing.T) {
	forEachStore(t, app.Options{AllowedOrigins: []string{vercel, "http://localhost:3000"}}, func(e *env) {
		r := e.want(e.do("GET", "/api/services", "", nil, "Origin", vercel), 200)
		if r.header.Get("Access-Control-Allow-Origin") != vercel || r.header.Get("Access-Control-Allow-Credentials") != "" {
			t.Fatalf("allowed origin headers: %v", r.header)
		}
		if !strings.Contains(strings.Join(r.header.Values("Vary"), ","), "Origin") {
			t.Fatal("missing Vary: Origin")
		}

		pre := e.want(e.do("OPTIONS", "/api/sessions", "", nil, "Origin", "http://localhost:3000",
			"Access-Control-Request-Method", "POST", "Access-Control-Request-Headers", "authorization,content-type"), 204)
		if pre.header.Get("Access-Control-Allow-Origin") != "http://localhost:3000" ||
			!strings.Contains(pre.header.Get("Access-Control-Allow-Headers"), "Authorization") ||
			!strings.Contains(pre.header.Get("Access-Control-Allow-Methods"), "POST") {
			t.Fatalf("preflight headers: %v", pre.header)
		}

		e.want(e.do("OPTIONS", "/api/sessions", "", nil, "Origin", "https://evil.example", "Access-Control-Request-Method", "POST"), 403)
		other := e.want(e.do("GET", "/api/services", "", nil, "Origin", "https://evil.example"), 200)
		if other.header.Get("Access-Control-Allow-Origin") != "" {
			t.Fatal("CORS header sent to an origin that is not allowed")
		}
	})
}

// readEvent reads SSE lines until one event arrives.
func readEvent(t *testing.T, sc *bufio.Scanner) (typ, data string) {
	t.Helper()
	for sc.Scan() {
		line := sc.Text()
		if v, ok := strings.CutPrefix(line, "event: "); ok {
			typ = v
		}
		if v, ok := strings.CutPrefix(line, "data: "); ok {
			data = v
		}
		if line == "" && typ != "" {
			return typ, data
		}
	}
	t.Fatalf("stream ended: %v", sc.Err())
	return "", ""
}

func TestLiveEventsAcrossOrigins(t *testing.T) {
	forEachStore(t, app.Options{}, func(e *env) {
		her := e.survivor()
		var s store.Session
		e.want(e.do("POST", "/api/sessions", her, map[string]string{"counsellorType": "therapist", "faithPath": "neutral", "mode": "chat"}), 201).json(&s)
		therapist := e.staff("therapist1")
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/accept", therapist, nil), 200)

		// EventSource cannot send headers, so the token goes in the query (as the PWA does).
		ctx, cancel := context.WithTimeout(context.Background(), 5*time.Second)
		defer cancel()
		req, _ := http.NewRequestWithContext(ctx, "GET", e.srv.URL+"/api/sessions/"+s.ID+"/events?token="+her, nil)
		req.Header.Set("Origin", vercel)
		res, err := http.DefaultClient.Do(req)
		if err != nil {
			t.Fatal(err)
		}
		defer res.Body.Close()
		if res.StatusCode != 200 || res.Header.Get("Content-Type") != "text/event-stream" || res.Header.Get("Access-Control-Allow-Origin") != vercel {
			t.Fatalf("stream: %d %v", res.StatusCode, res.Header)
		}
		sc := bufio.NewScanner(res.Body)
		for sc.Scan() && sc.Text() != "" { // ": connected" comment
		}
		e.want(e.do("POST", "/api/staff/sessions/"+s.ID+"/messages", therapist, map[string]string{"body": "live hello"}), 201)
		typ, data := readEvent(t, sc)
		if typ != "message" || !strings.Contains(data, "live hello") {
			t.Fatalf("event %q %s", typ, data)
		}

		// Someone else's token cannot listen.
		other := e.survivor()
		e.want(e.do("GET", "/api/sessions/"+s.ID+"/events?token="+other, "", nil), 404)
	})
}

// failingStore fails every read of services, like a database outage.
type failingStore struct{ store.Store }

func (failingStore) ListServices(context.Context) ([]store.Service, error) {
	return nil, errors.New("connection refused: secret-db-host:5432")
}

func (failingStore) Ping(context.Context) error { return errors.New("down") }

func TestStoreErrorsBecomeGeneric500(t *testing.T) {
	mem, _ := store.OpenMemory("")
	e := newEnv(t, failingStore{mem}, app.Options{})
	r := e.want(e.do("GET", "/api/services", "", nil), 500)
	if r.errMsg() != "internal error" || bytes.Contains(r.body, []byte("secret-db-host")) {
		t.Fatalf("500 body leaks internals: %s", r.body)
	}
	e.want(e.do("GET", "/api/health", "", nil), 503)
}
