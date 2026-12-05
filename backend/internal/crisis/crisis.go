// Package crisis backs the "I'm not safe right now" button (decision #14).
//
// Tapping it always records an alert with a follow-up due in 24 hours. If a therapist is
// online, it also opens a crisis-priority chat session that jumps to the top of the queue.
// The emergency contacts themselves live in the PWA so they show even offline.
// AI never handles a crisis.
package crisis

import (
	"cmp"
	"errors"
	"net/http"
	"slices"
	"strings"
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
	st   store.Store
	hub  *sse.Hub
	auth *auth.Auth
}

// New makes a Handler.
func New(st store.Store, hub *sse.Hub, a *auth.Auth) *Handler {
	return &Handler{st: st, hub: hub, auth: a}
}

var errNotHers = errors.New("alert belongs to someone else")

// Register adds the routes.
func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/crisis/status", h.status)
	mux.HandleFunc("POST /api/crisis", h.auth.Survivor(h.raise))
	mux.HandleFunc("POST /api/crisis/{id}/safe", h.auth.Survivor(h.safe))

	c := h.auth.Staff(store.RoleTherapist, store.RoleReligious)
	mux.HandleFunc("GET /api/staff/crisis", c(h.list))
	mux.HandleFunc("POST /api/staff/crisis/{id}/followed-up", c(h.followedUp))
}

// status is public so the button can say "a counsellor is online" before she signs in.
func (h *Handler) status(w http.ResponseWriter, r *http.Request) {
	online, err := h.st.TherapistOnline(r.Context())
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]bool{"counsellorOnline": online})
}

func (h *Handler) raise(w http.ResponseWriter, r *http.Request, sid string) {
	ctx := r.Context()
	online, err := h.st.TherapistOnline(ctx)
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	now := store.Now()
	alert := store.CrisisAlert{ID: ids.New(), SurvivorID: sid, CreatedAt: now, FollowUpDue: now.Add(FollowUpWithin)}
	var session *store.Session
	if online {
		survivor, err := h.st.GetSurvivor(ctx, sid)
		if err != nil {
			httpx.Internal(w, r, err)
			return
		}
		s := sessions.NewSession(survivor, store.RoleTherapist, "neutral", "chat", "crisis", "")
		alert.SessionID = s.ID
		session = &s
	}
	// The alert and its session are stored together, or not at all.
	if err := h.st.CreateCrisis(ctx, alert, session); err != nil {
		httpx.Internal(w, r, err)
		return
	}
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
	_, err := h.st.UpdateCrisisAlert(r.Context(), r.PathValue("id"), func(a *store.CrisisAlert) error {
		if a.SurvivorID != sid {
			return errNotHers
		}
		now := store.Now()
		a.MarkedSafeAt = &now
		return nil
	})
	if errors.Is(err, store.ErrNotFound) || errors.Is(err, errNotHers) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]bool{"ok": true})
}

func (h *Handler) list(w http.ResponseWriter, r *http.Request, st store.Staff) {
	out, err := h.st.ListCrisisAlerts(r.Context())
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	// open follow-ups first, soonest due first
	slices.SortFunc(out, func(a, b store.CrisisAlert) int {
		if (a.FollowedUpAt == nil) != (b.FollowedUpAt == nil) {
			if a.FollowedUpAt == nil {
				return -1
			}
			return 1
		}
		return cmp.Or(a.FollowUpDue.Compare(b.FollowUpDue), strings.Compare(a.ID, b.ID))
	})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) followedUp(w http.ResponseWriter, r *http.Request, st store.Staff) {
	out, err := h.st.UpdateCrisisAlert(r.Context(), r.PathValue("id"), func(a *store.CrisisAlert) error {
		now := store.Now()
		a.FollowedUpAt = &now
		return nil
	})
	if errors.Is(err, store.ErrNotFound) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, out)
}
