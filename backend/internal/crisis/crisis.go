// Package crisis backs the "I'm not safe right now" button (decision #14).
//
// Tapping it always records an alert with a follow-up due in 24 hours. If a therapist is
// online, it also opens a crisis-priority chat session that jumps to the top of the queue.
// The emergency contacts themselves live in the PWA so they show even offline.
// AI never handles a crisis.
package crisis

import (
	"net/http"
	"slices"
	"time"

	"mela/internal/auth"
	"mela/internal/platform/httpx"
	"mela/internal/platform/ids"
	"mela/internal/platform/sse"
	"mela/internal/platform/store"
	"mela/internal/sessions"
)

// FollowUpWithin is how soon a counsellor must follow up.
const FollowUpWithin = 24 * time.Hour

// Handler serves crisis routes.
type Handler struct {
	st   *store.Store
	hub  *sse.Hub
	auth *auth.Auth
}

// New makes a Handler.
func New(st *store.Store, hub *sse.Hub, a *auth.Auth) *Handler {
	return &Handler{st: st, hub: hub, auth: a}
}

// Register adds the routes.
func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/crisis/status", h.status)
	mux.HandleFunc("POST /api/crisis", h.auth.Survivor(h.raise))
	mux.HandleFunc("POST /api/crisis/{id}/safe", h.auth.Survivor(h.safe))

	c := h.auth.Staff(store.RoleTherapist, store.RoleReligious)
	mux.HandleFunc("GET /api/staff/crisis", c(h.list))
	mux.HandleFunc("POST /api/staff/crisis/{id}/followed-up", c(h.followedUp))
}

func therapistOnline(d *store.Data) bool {
	for _, s := range d.Staff {
		if s.Role == store.RoleTherapist && s.Online {
			return true
		}
	}
	return false
}

// status is public so the button can say "a counsellor is online" before she signs in.
func (h *Handler) status(w http.ResponseWriter, r *http.Request) {
	var online bool
	_ = h.st.Read(func(d *store.Data) error { online = therapistOnline(d); return nil })
	httpx.JSON(w, http.StatusOK, map[string]bool{"counsellorOnline": online})
}

func (h *Handler) raise(w http.ResponseWriter, r *http.Request, sid string) {
	now := time.Now().UTC()
	var (
		alert   store.CrisisAlert
		session *store.Session
		online  bool
	)
	_ = h.st.Update(func(d *store.Data) error {
		online = therapistOnline(d)
		a := &store.CrisisAlert{ID: ids.New(), SurvivorID: sid, CreatedAt: now, FollowUpDue: now.Add(FollowUpWithin)}
		if online {
			s := sessions.Open(d, sid, store.RoleTherapist, "neutral", "chat", "crisis")
			a.SessionID = s.ID
			cp := *s
			session = &cp
		}
		d.CrisisAlerts[a.ID] = a
		alert = *a
		return nil
	})
	h.hub.Publish(sessions.StaffTopic, sse.Event{Type: "crisis.alert", Data: alert})
	if session != nil {
		h.hub.Publish(sessions.StaffTopic, sse.Event{Type: "session.requested", Data: *session})
	}
	httpx.JSON(w, http.StatusCreated, map[string]any{
		"alert":            alert,
		"counsellorOnline": online,
		"session":          session, // null when nobody is online: the app shows emergency contacts
	})
}

func (h *Handler) safe(w http.ResponseWriter, r *http.Request, sid string) {
	err := h.st.Update(func(d *store.Data) error {
		a := d.CrisisAlerts[r.PathValue("id")]
		if a == nil || a.SurvivorID != sid {
			return store.ErrNotFound
		}
		now := time.Now().UTC()
		a.MarkedSafeAt = &now
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) list(w http.ResponseWriter, r *http.Request, st store.Staff) {
	out := []store.CrisisAlert{}
	_ = h.st.Read(func(d *store.Data) error {
		for _, a := range d.CrisisAlerts {
			out = append(out, *a)
		}
		return nil
	})
	// open follow-ups first, soonest due first
	slices.SortFunc(out, func(a, b store.CrisisAlert) int {
		if (a.FollowedUpAt == nil) != (b.FollowedUpAt == nil) {
			if a.FollowedUpAt == nil {
				return -1
			}
			return 1
		}
		return a.FollowUpDue.Compare(b.FollowUpDue)
	})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) followedUp(w http.ResponseWriter, r *http.Request, st store.Staff) {
	var out store.CrisisAlert
	err := h.st.Update(func(d *store.Data) error {
		a := d.CrisisAlerts[r.PathValue("id")]
		if a == nil {
			return store.ErrNotFound
		}
		now := time.Now().UTC()
		a.FollowedUpAt = &now
		out = *a
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	httpx.JSON(w, http.StatusOK, out)
}
