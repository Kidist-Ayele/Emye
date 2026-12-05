// Package auth handles anonymous survivor accounts and staff logins.
//
// Survivors: POST /api/auth/anonymous returns a random token. No name, phone or email is ever asked.
// Staff:     POST /api/staff/login with a seeded demo username and password.
// Tokens go in "Authorization: Bearer <token>". EventSource cannot set headers, so
// GET .../events routes may pass ?token= instead.
package auth

import (
	"crypto/subtle"
	"net/http"
	"net/mail"
	"slices"
	"strings"
	"time"
	"unicode/utf8"

	"mela/internal/platform/httpx"
	"mela/internal/platform/ids"
	"mela/internal/platform/store"
)

// Auth issues and checks tokens.
type Auth struct{ st *store.Store }

// New makes an Auth.
func New(st *store.Store) *Auth { return &Auth{st: st} }

// Register adds the auth routes.
func (a *Auth) Register(mux *http.ServeMux) {
	mux.HandleFunc("POST /api/auth/anonymous", a.anonymous)
	mux.HandleFunc("GET /api/profile", a.Survivor(a.getProfile))
	mux.HandleFunc("POST /api/profile", a.Survivor(a.updateProfile))
	mux.HandleFunc("POST /api/staff/login", a.staffLogin)
	mux.HandleFunc("GET /api/staff/me", a.Staff()(func(w http.ResponseWriter, r *http.Request, s store.Staff) {
		httpx.JSON(w, http.StatusOK, s)
	}))
}

func (a *Auth) anonymous(w http.ResponseWriter, r *http.Request) {
	id, token := ids.New(), ids.Token()
	err := a.st.Update(func(d *store.Data) error {
		d.Survivors[id] = &store.Survivor{ID: id, CreatedAt: time.Now().UTC()}
		d.Tokens[ids.Hash(token)] = "survivor:" + id
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusInternalServerError, "could not create account")
		return
	}
	httpx.JSON(w, http.StatusCreated, map[string]string{"token": token})
}

func (a *Auth) getProfile(w http.ResponseWriter, r *http.Request, sid string) {
	var out struct {
		Nickname           string `json:"nickname"`
		Email              string `json:"email"`
		EmailNotifications bool   `json:"emailNotifications"`
	}
	err := a.st.Read(func(d *store.Data) error {
		sv := d.Survivors[sid]
		if sv == nil {
			return store.ErrNotFound
		}
		out.Nickname = sv.Nickname
		out.Email = sv.Email
		out.EmailNotifications = sv.EmailNotifications
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "profile not found")
		return
	}
	httpx.JSON(w, http.StatusOK, out)
}

func (a *Auth) updateProfile(w http.ResponseWriter, r *http.Request, sid string) {
	var in struct {
		Nickname           string `json:"nickname"`
		Email              string `json:"email"`
		EmailNotifications bool   `json:"emailNotifications"`
	}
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
	if err != nil || addr.Address != email || !strings.Contains(email, ".") {
		httpx.Error(w, http.StatusBadRequest, "valid email is required")
		return
	}
	err = a.st.Update(func(d *store.Data) error {
		sv := d.Survivors[sid]
		if sv == nil {
			return store.ErrNotFound
		}
		sv.Nickname = nickname
		sv.Email = email
		sv.EmailNotifications = in.EmailNotifications
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "account not found")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{
		"nickname":           nickname,
		"email":              email,
		"emailNotifications": in.EmailNotifications,
	})
}

func (a *Auth) staffLogin(w http.ResponseWriter, r *http.Request) {
	var in struct {
		Username string `json:"username"`
		Password string `json:"password"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	token := ids.Token()
	var out store.Staff
	err := a.st.Update(func(d *store.Data) error {
		for _, s := range d.Staff {
			if s.Username == in.Username &&
				subtle.ConstantTimeCompare([]byte(s.Password), []byte(in.Password)) == 1 {
				d.Tokens[ids.Hash(token)] = "staff:" + s.ID
				out = *s
				return nil
			}
		}
		return store.ErrNotFound
	})
	if err != nil {
		httpx.Error(w, http.StatusUnauthorized, "wrong username or password")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]any{"token": token, "staff": out})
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

func (a *Auth) lookup(r *http.Request) string {
	t := bearer(r)
	if t == "" {
		return ""
	}
	var who string
	_ = a.st.Read(func(d *store.Data) error {
		who = d.Tokens[ids.Hash(t)]
		return nil
	})
	return who
}

// SurvivorHandler receives the caller's anonymous survivor id.
type SurvivorHandler func(w http.ResponseWriter, r *http.Request, survivorID string)

// Survivor wraps a handler that needs a survivor token.
func (a *Auth) Survivor(h SurvivorHandler) http.HandlerFunc {
	return func(w http.ResponseWriter, r *http.Request) {
		who := a.lookup(r)
		id, ok := strings.CutPrefix(who, "survivor:")
		if !ok {
			httpx.Error(w, http.StatusUnauthorized, "sign in required")
			return
		}
		h(w, r, id)
	}
}

// StaffHandler receives a copy of the signed-in staff member.
type StaffHandler func(w http.ResponseWriter, r *http.Request, s store.Staff)

// Staff wraps a handler that needs a staff token. With roles given, only those roles pass.
func (a *Auth) Staff(roles ...string) func(StaffHandler) http.HandlerFunc {
	return func(h StaffHandler) http.HandlerFunc {
		return func(w http.ResponseWriter, r *http.Request) {
			id, ok := strings.CutPrefix(a.lookup(r), "staff:")
			if !ok {
				httpx.Error(w, http.StatusUnauthorized, "staff sign in required")
				return
			}
			var s store.Staff
			err := a.st.Read(func(d *store.Data) error {
				p := d.Staff[id]
				if p == nil {
					return store.ErrNotFound
				}
				s = *p
				return nil
			})
			if err != nil {
				httpx.Error(w, http.StatusUnauthorized, "staff sign in required")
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
