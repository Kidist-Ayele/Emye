// Package sessions runs "Talk to someone": she asks for a therapist or a religious leader,
// by chat or audio (no video), and a counsellor picks the request up in the console.
//
// Audio uses WebRTC in the browsers; this server only relays the signalling messages
// (messages with kind "signal"), so audio never passes through it.
package sessions

import (
	"cmp"
	"errors"
	"net/http"
	"slices"
	"strings"

	"mela/internal/auth"
	"mela/internal/platform/httpx"
	"mela/internal/platform/ids"
	"mela/internal/platform/sse"
	"mela/internal/platform/store"
)

// Handler serves session routes.
type Handler struct {
	st   store.Store
	hub  *sse.Hub
	auth *auth.Auth
}

// New makes a Handler.
func New(st store.Store, hub *sse.Hub, a *auth.Auth) *Handler {
	return &Handler{st: st, hub: hub, auth: a}
}

// FaithPaths are the allowed healing paths.
var FaithPaths = []string{"orthodox", "muslim", "protestant", "catholic", "neutral"}

// StaffTopic is where the console listens for new requests and crisis alerts.
const StaffTopic = "staff"

// Topic returns the SSE topic for one session.
func Topic(id string) string { return "session:" + id }

// MaxMessageBytes caps one chat message (WebRTC signalling payloads included).
const MaxMessageBytes = 16 << 10

// errGone marks a session that exists but may not be used by this caller.
var errGone = errors.New("session not available")

// Register adds the routes.
func (h *Handler) Register(mux *http.ServeMux) {
	s := h.auth.Survivor
	mux.HandleFunc("POST /api/sessions", s(h.create))
	mux.HandleFunc("GET /api/sessions/mine", s(h.mine))
	mux.HandleFunc("GET /api/sessions/{id}", s(h.get))
	mux.HandleFunc("GET /api/sessions/{id}/messages", s(h.messages))
	mux.HandleFunc("POST /api/sessions/{id}/messages", s(h.send))
	mux.HandleFunc("POST /api/sessions/{id}/close", s(h.closeBySurvivor))
	mux.HandleFunc("GET /api/sessions/{id}/events", s(h.events))

	c := h.auth.Staff(store.RoleTherapist, store.RoleReligious)
	mux.HandleFunc("POST /api/staff/presence", c(h.presence))
	mux.HandleFunc("GET /api/staff/sessions", c(h.staffList))
	mux.HandleFunc("POST /api/staff/sessions/{id}/accept", c(h.accept))
	mux.HandleFunc("GET /api/staff/sessions/{id}/messages", c(h.staffMessages))
	mux.HandleFunc("POST /api/staff/sessions/{id}/messages", c(h.staffSend))
	mux.HandleFunc("POST /api/staff/sessions/{id}/close", c(h.staffClose))
	mux.HandleFunc("GET /api/staff/sessions/{id}/events", c(h.staffSessionEvents))
	mux.HandleFunc("GET /api/staff/events", c(h.staffEvents))
}

// NewSession builds a waiting session (not yet stored). Crisis uses it too.
// The alias is the nickname she typed for this request, else her profile nickname,
// else a random one, so the counsellor never sees a real name.
func NewSession(survivor store.Survivor, counsellorType, faithPath, mode, priority, preferredNickname string) store.Session {
	alias := sanitizeNickname(preferredNickname)
	if alias == "" {
		alias = sanitizeNickname(survivor.Nickname)
	}
	if alias == "" {
		alias = nickname()
	}
	return store.Session{
		ID:             ids.New(),
		SurvivorID:     survivor.ID,
		Nickname:       alias,
		CounsellorType: counsellorType,
		FaithPath:      faithPath,
		Mode:           mode,
		Status:         "waiting",
		Priority:       priority,
		CreatedAt:      store.Now(),
	}
}

func sanitizeNickname(raw string) string {
	clean := strings.Join(strings.Fields(raw), " ")
	runes := []rune(clean)
	if len(runes) > 32 {
		clean = string(runes[:32])
	}
	return clean
}

// nickname gives her a random display name so the counsellor never sees a real one.
func nickname() string {
	words := []string{"Sunrise", "Olive", "River", "Meadow", "Star", "Cedar", "Dove", "Lily"}
	id := ids.New()
	return words[int(id[0])%len(words)] + "-" + strings.ToUpper(id[:3])
}

func newestFirst(out []store.Session) {
	slices.SortFunc(out, func(a, b store.Session) int {
		return cmp.Or(b.CreatedAt.Compare(a.CreatedAt), strings.Compare(a.ID, b.ID))
	})
}

func (h *Handler) create(w http.ResponseWriter, r *http.Request, sid string) {
	var in struct {
		CounsellorType string `json:"counsellorType"`
		FaithPath      string `json:"faithPath"`
		Mode           string `json:"mode"`
		Nickname       string `json:"nickname"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	if in.CounsellorType != store.RoleTherapist && in.CounsellorType != store.RoleReligious {
		httpx.Error(w, http.StatusBadRequest, "counsellorType must be therapist or religious")
		return
	}
	if in.Mode != "chat" && in.Mode != "audio" {
		httpx.Error(w, http.StatusBadRequest, "mode must be chat or audio")
		return
	}
	if !slices.Contains(FaithPaths, in.FaithPath) {
		httpx.Error(w, http.StatusBadRequest, "unknown faithPath")
		return
	}
	if in.CounsellorType == store.RoleReligious && in.FaithPath == "neutral" {
		httpx.Error(w, http.StatusBadRequest, "a religious leader needs a faith path")
		return
	}
	survivor, err := h.st.GetSurvivor(r.Context(), sid)
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	out := NewSession(survivor, in.CounsellorType, in.FaithPath, in.Mode, "normal", in.Nickname)
	if err := h.st.CreateSession(r.Context(), out); err != nil {
		httpx.Internal(w, r, err)
		return
	}
	h.hub.Publish(StaffTopic, sse.Event{Type: "session.requested", Data: out})
	httpx.JSON(w, http.StatusCreated, out)
}

func (h *Handler) mine(w http.ResponseWriter, r *http.Request, sid string) {
	out, err := h.st.ListSessionsBySurvivor(r.Context(), sid)
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	newestFirst(out)
	httpx.JSON(w, http.StatusOK, out)
}

// own returns the session if it belongs to this survivor. It writes the error response
// itself and returns ok=false otherwise.
func (h *Handler) own(w http.ResponseWriter, r *http.Request, sid string) (store.Session, bool) {
	s, err := h.st.GetSession(r.Context(), r.PathValue("id"))
	if errors.Is(err, store.ErrNotFound) || (err == nil && s.SurvivorID != sid) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return s, false
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return s, false
	}
	return s, true
}

func (h *Handler) get(w http.ResponseWriter, r *http.Request, sid string) {
	if s, ok := h.own(w, r, sid); ok {
		httpx.JSON(w, http.StatusOK, s)
	}
}

func (h *Handler) writeMessages(w http.ResponseWriter, r *http.Request, id string) {
	out, err := h.st.ListMessages(r.Context(), id)
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) messages(w http.ResponseWriter, r *http.Request, sid string) {
	if s, ok := h.own(w, r, sid); ok {
		h.writeMessages(w, r, s.ID)
	}
}

// post stores a message on a live session and pushes it to both sides.
func (h *Handler) post(w http.ResponseWriter, r *http.Request, from string, allowed func(store.Session) bool) {
	id := r.PathValue("id")
	var in struct {
		Kind string `json:"kind"`
		Body string `json:"body"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	if in.Kind == "" {
		in.Kind = "text"
	}
	if in.Kind != "text" && in.Kind != "signal" {
		httpx.Error(w, http.StatusBadRequest, "kind must be text or signal")
		return
	}
	if strings.TrimSpace(in.Body) == "" {
		httpx.Error(w, http.StatusBadRequest, "empty message")
		return
	}
	if len(in.Body) > MaxMessageBytes {
		httpx.Error(w, http.StatusRequestEntityTooLarge, "message too long")
		return
	}
	s, err := h.st.GetSession(r.Context(), id)
	if errors.Is(err, store.ErrNotFound) || (err == nil && (!allowed(s) || s.Status == "closed")) {
		httpx.Error(w, http.StatusNotFound, "session not found or closed")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	out := store.Message{ID: ids.New(), SessionID: id, From: from, Kind: in.Kind, Body: in.Body, At: store.Now()}
	if in.Kind == "text" { // signalling is relayed, never stored
		if err := h.st.AddMessage(r.Context(), out); err != nil {
			httpx.Internal(w, r, err)
			return
		}
	}
	h.hub.Publish(Topic(id), sse.Event{Type: "message", Data: out})
	httpx.JSON(w, http.StatusCreated, out)
}

func (h *Handler) send(w http.ResponseWriter, r *http.Request, sid string) {
	h.post(w, r, "survivor", func(s store.Session) bool { return s.SurvivorID == sid })
}

func (h *Handler) closeSession(w http.ResponseWriter, r *http.Request, allowed func(store.Session) bool) {
	id := r.PathValue("id")
	out, err := h.st.UpdateSession(r.Context(), id, func(s *store.Session) error {
		if !allowed(*s) {
			return errGone
		}
		s.Status = "closed"
		return nil
	})
	if errors.Is(err, store.ErrNotFound) || errors.Is(err, errGone) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	h.hub.Publish(Topic(id), sse.Event{Type: "session.updated", Data: out})
	h.hub.Publish(StaffTopic, sse.Event{Type: "session.updated", Data: out})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) closeBySurvivor(w http.ResponseWriter, r *http.Request, sid string) {
	h.closeSession(w, r, func(s store.Session) bool { return s.SurvivorID == sid })
}

func (h *Handler) events(w http.ResponseWriter, r *http.Request, sid string) {
	if s, ok := h.own(w, r, sid); ok {
		h.hub.Serve(w, r, Topic(s.ID))
	}
}

// --- console side ---

// visible says whether this counsellor may see the session.
func visible(s store.Session, st store.Staff) bool {
	if s.StaffID != "" {
		return s.StaffID == st.ID
	}
	if s.Priority == "crisis" {
		return st.Role == store.RoleTherapist
	}
	if s.CounsellorType != st.Role {
		return false
	}
	return st.Role != store.RoleReligious || s.FaithPath == st.FaithPath
}

func (h *Handler) presence(w http.ResponseWriter, r *http.Request, st store.Staff) {
	var in struct {
		Online bool `json:"online"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	if err := h.st.SetStaffOnline(r.Context(), st.ID, in.Online); err != nil {
		httpx.Internal(w, r, err)
		return
	}
	httpx.JSON(w, http.StatusOK, map[string]bool{"online": in.Online})
}

var sessionStatuses = []string{"", "waiting", "active", "closed"}

func (h *Handler) staffList(w http.ResponseWriter, r *http.Request, st store.Staff) {
	status := r.URL.Query().Get("status")
	if !slices.Contains(sessionStatuses, status) {
		httpx.Error(w, http.StatusBadRequest, "status must be waiting, active or closed")
		return
	}
	all, err := h.st.ListSessions(r.Context(), status)
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	out := []store.Session{}
	for _, s := range all {
		if visible(s, st) {
			out = append(out, s)
		}
	}
	slices.SortFunc(out, func(a, b store.Session) int {
		if a.Priority != b.Priority { // crisis first
			if a.Priority == "crisis" {
				return -1
			}
			return 1
		}
		return cmp.Or(a.CreatedAt.Compare(b.CreatedAt), strings.Compare(a.ID, b.ID))
	})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) accept(w http.ResponseWriter, r *http.Request, st store.Staff) {
	id := r.PathValue("id")
	out, err := h.st.UpdateSession(r.Context(), id, func(s *store.Session) error {
		if s.Status != "waiting" || !visible(*s, st) {
			return errGone
		}
		s.Status, s.StaffID, s.StaffName = "active", st.ID, st.DisplayName
		return nil
	})
	if errors.Is(err, store.ErrNotFound) || errors.Is(err, errGone) {
		httpx.Error(w, http.StatusConflict, "already taken or not found")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	h.hub.Publish(Topic(id), sse.Event{Type: "session.updated", Data: out})
	h.hub.Publish(StaffTopic, sse.Event{Type: "session.updated", Data: out})
	httpx.JSON(w, http.StatusOK, out)
}

// assigned returns the session if this counsellor accepted it, writing the error otherwise.
func (h *Handler) assigned(w http.ResponseWriter, r *http.Request, st store.Staff) (store.Session, bool) {
	s, err := h.st.GetSession(r.Context(), r.PathValue("id"))
	if errors.Is(err, store.ErrNotFound) || (err == nil && s.StaffID != st.ID) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return s, false
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return s, false
	}
	return s, true
}

func (h *Handler) staffMessages(w http.ResponseWriter, r *http.Request, st store.Staff) {
	if s, ok := h.assigned(w, r, st); ok {
		h.writeMessages(w, r, s.ID)
	}
}

func (h *Handler) staffSend(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.post(w, r, "staff", func(s store.Session) bool { return s.StaffID == st.ID })
}

func (h *Handler) staffClose(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.closeSession(w, r, func(s store.Session) bool { return s.StaffID == st.ID })
}

func (h *Handler) staffSessionEvents(w http.ResponseWriter, r *http.Request, st store.Staff) {
	if s, ok := h.assigned(w, r, st); ok {
		h.hub.Serve(w, r, Topic(s.ID))
	}
}

func (h *Handler) staffEvents(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.hub.Serve(w, r, StaffTopic)
}
