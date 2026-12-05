// Package auth handles anonymous survivor accounts and staff logins.
//
// Survivors: POST /api/auth/anonymous returns a random token. No name or phone is asked;
// a nickname and an optional notification email can be added later (POST /api/profile).
// Staff:     POST /api/staff/login with username and password (PBKDF2-hashed, see password.go).
// Tokens go in "Authorization: Bearer <token>". EventSource cannot set headers, so
// GET .../events routes may pass ?token= instead. Only SHA-256 hashes of tokens are stored.
// Survivor tokens never expire (her only identity); staff tokens expire after StaffTokenTTL.
package auth

import (
	"errors"
	"math"
	"net/http"
	"net/mail"
	"slices"
	"strconv"
	"strings"
	"time"
	"unicode/utf8"

	"mela/internal/platform/httpx"
	"mela/internal/platform/ids"
	"mela/internal/platform/ratelimit"
	"mela/internal/platform/store"
)

// Options tune auth. Zero values get safe defaults.
type Options struct {
	StaffTokenTTL time.Duration // default 12h
	TrustProxy    bool          // use X-Forwarded-For for rate limiting (behind Render's proxy)
}

// Auth issues and checks tokens.
type Auth struct {
	st   store.Store
	opts Options

	loginByIP       *ratelimit.Limiter // failed staff logins per client address
	loginByUsername *ratelimit.Limiter // failed staff logins per username
	anonByIP        *ratelimit.Limiter // new anonymous accounts per client address
	dummyHash       string             // compared when the username is unknown, so timing is the same
}

// New makes an Auth.
func New(st store.Store, opts Options) *Auth {
	if opts.StaffTokenTTL <= 0 {
		opts.StaffTokenTTL = 12 * time.Hour
	}
	dummy, err := HashPassword(ids.Token())
	if err != nil {
		panic(err) // crypto/rand failed: nothing else will work either
	}
	return &Auth{
		st:              st,
		opts:            opts,
		loginByIP:       ratelimit.New(20, 15*time.Minute),
		loginByUsername: ratelimit.New(10, 15*time.Minute),
		anonByIP:        ratelimit.New(30, 10*time.Minute),
		dummyHash:       dummy,
	}
}

// Register adds the auth routes.
func (a *Auth) Register(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/auth/anonymous", a.anonymous)
	mux.HandleFunc("GET /api/profile", a.Survivor(a.getProfile))
	mux.HandleFunc("POST /api/profile", a.Survivor(a.updateProfile))
	mux.HandleFunc("POST /api/staff/login", a.staffLogin)
	mux.HandleFunc("POST /api/staff/logout", a.Staff()(a.staffLogout))
	mux.HandleFunc("GET /api/staff/me", a.Staff()(func(w http.ResponseWriter, r *http.Request, s store.Staff) {
		httpx.JSON(w, http.StatusOK, s)
	}))
}

func tooMany(w http.ResponseWriter, retry time.Duration) {
	w.Header().Set("Retry-After", strconv.Itoa(int(math.Ceil(retry.Seconds()))))
	httpx.Error(w, http.StatusTooManyRequests, "too many attempts, try again later")
}

func (a *Auth) anonymous(w http.ResponseWriter, r *http.Request) {
	if ok, retry := a.anonByIP.Allow(ratelimit.ClientIP(r, a.opts.TrustProxy)); !ok {
		tooMany(w, retry)
		return
	}
	id, token := ids.New(), ids.Token()
	if err := a.st.CreateSurvivor(r.Context(), store.Survivor{ID: id, CreatedAt: store.Now()}, ids.Hash(token)); err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]string{"token": token})
}

type profile struct {
	Nickname           string `json:"nickname"`
	Email              string `json:"email"`
	EmailNotifications bool   `json:"emailNotifications"`
}

func (a *Auth) getProfile(w http.ResponseWriter, r *http.Request, sid string) {
	sv, err := a.st.GetSurvivor(r.Context(), sid)
	if errors.Is(err, store.ErrNotFound) {
		httpx.Error(w, http.StatusNotFound, "profile not found")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, profile{sv.Nickname, sv.Email, sv.EmailNotifications})
}

func (a *Auth) updateProfile(w http.ResponseWriter, r *http.Request, sid string) {
	var in profile
	if !httpx.Decode(w, r, &in) {
		return
	}
	nickname := strings.Join(strings.Fields(in.Nickname), " ")
	if n := utf8.RuneCountInString(nickname); n < 2 || n > 32 {
		httpx.Error(w, http.StatusBadRequest, "nickname must be between 2 and 32 characters")
		return
	}
	email := strings.ToLower(strings.TrimSpace(in.Email))
	addr, err := mail.ParseAddress(email)
	if err != nil || addr.Address != email || !strings.Contains(email, ".") || len(email) > 254 {
		httpx.Error(w, http.StatusBadRequest, "valid email is required")
		return
	}
	err = a.st.UpdateSurvivorProfile(r.Context(), sid, nickname, email, in.EmailNotifications)
	if errors.Is(err, store.ErrNotFound) {
		httpx.Error(w, http.StatusNotFound, "account not found")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, profile{nickname, email, in.EmailNotifications})
}

func (a *Auth) staffLogin(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	ip := ratelimit.ClientIP(r, a.opts.TrustProxy)
	// Checked before hashing, so a flood of guesses cannot burn CPU either.
	for _, check := range []struct {
		l   *ratelimit.Limiter
		key string
	}{{a.loginByIP, ip}, {a.loginByUsername, in.Username}} {
		if blocked, retry := check.l.Blocked(check.key); blocked {
			tooMany(w, retry)
			return
		}
	}

	s, err := a.st.GetStaffByUsername(r.Context(), in.Username)
	if err != nil && !errors.Is(err, store.ErrNotFound) {
		httpx.Internal(w, r, err)
		return
	}
	hash := s.PasswordHash
	if err != nil {
		hash = a.dummyHash // same work for unknown usernames
	}
	if !CheckPassword(hash, in.Password) || err != nil {
		a.loginByIP.Add(ip)
		a.loginByUsername.Add(in.Username)
		httpx.Error(w, http.StatusUnauthorized, "wrong username or password")
		return
	}

	token := ids.Token()
	expires := store.Now().Add(a.opts.StaffTokenTTL)
	if err := a.st.CreateStaffToken(r.Context(), ids.Hash(token), s.ID, expires); err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"token": token, "staff": s, "expiresAt": expires})
}

func (a *Auth) staffLogout(w http.ResponseWriter, r *http.Request, _ store.Staff) {
	if err := a.st.DeleteToken(r.Context(), ids.Hash(bearer(r))); err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func bearer(r *http.Request) string {
	if h := r.Header.Get("Authorization"); strings.HasPrefix(h, "Bearer ") {
		return strings.TrimPrefix(h, "Bearer ")
	}
	if r.Method == http.MethodGet && strings.HasSuffix(r.URL.Path, "/events") {
		return r.URL.Query().Get("token")
	}
	return ""
}

// lookup returns who sent the request. ok is false for a missing, unknown or expired token;
// err is set only when the store failed.
func (a *Auth) lookup(r *http.Request) (p store.Principal, ok bool, err error) {
	t := bearer(r)
	if t == "" {
		return p, false, nil
	}
	p, err = a.st.LookupToken(r.Context(), ids.Hash(t), time.Now())
	if errors.Is(err, store.ErrNotFound) {
		return p, false, nil
	}
	return p, err == nil, err
}

// SurvivorHandler receives the caller's anonymous survivor id.
type SurvivorHandler func(w http.ResponseWriter, r *http.Request, survivorID string)

// Survivor wraps a handler that needs a survivor token.
func (a *Auth) Survivor(h SurvivorHandler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		p, ok, err := a.lookup(r)
		if err != nil {
			httpx.Internal(w, r, err)
			return
		}
		if !ok || p.Kind != "survivor" {
			httpx.Error(w, http.StatusUnauthorized, "sign in required")
			return
		}
		h(w, r, p.ID)
	}
}

// StaffHandler receives a copy of the signed-in staff member.
type StaffHandler func(w http.ResponseWriter, r *http.Request, s store.Staff)

// Staff wraps a handler that needs a staff token. With roles given, only those roles pass.
func (a *Auth) Staff(roles ...string) func(StaffHandler) http.HandlerFunc {
	return func(h StaffHandler) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			p, ok, err := a.lookup(r)
			if err != nil {
				httpx.Internal(w, r, err)
				return
			}
			if !ok || p.Kind != "staff" {
				httpx.Error(w, http.StatusUnauthorized, "staff sign in required")
				return
			}
			s, err := a.st.GetStaff(r.Context(), p.ID)
			if errors.Is(err, store.ErrNotFound) {
				httpx.Error(w, http.StatusUnauthorized, "staff sign in required")
				return
			}
			if err != nil {
				httpx.Internal(w, r, err)
				return
			}
			if len(roles) > 0 && !slices.Contains(roles, s.Role) {
				httpx.Error(w, http.StatusForbidden, "not allowed for your role")
				return
			}
			h(w, r, s)
		}
	}
}
