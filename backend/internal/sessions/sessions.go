// Package sessions runs "Talk to someone": she asks for a therapist or a religious leader,
// by chat or audio (no video), and a counsellor picks the request up in the console.
//
// Audio uses WebRTC in the browsers; this server only relays the signalling messages
// (messages with kind "signal"), so audio never passes through it.
package sessions

import (
	"net/http"
	"slices"
	"strings"
	"time"

	"mela/internal/auth"
	"mela/internal/platform/httpx"
	"mela/internal/platform/ids"
	"mela/internal/platform/sse"
	"mela/internal/platform/store"
)

// Handler serves session routes.
type Handler struct {
	st   *store.Store
	hub  *sse.Hub
	auth *auth.Auth
}

// New makes a Handler.
func New(st *store.Store, hub *sse.Hub, a *auth.Auth) *Handler {
	return &Handler{st: st, hub: hub, auth: a}
}

// FaithPaths are the allowed healing paths.
var FaithPaths = []string{"orthodox", "muslim", "protestant", "catholic", "neutral"}

// StaffTopic is where the console listens for new requests and crisis alerts.
const StaffTopic = "staff"

// Topic returns the SSE topic for one session.
func Topic(id string) string { return "session:" + id }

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

// Open creates a waiting session. Crisis uses it too.
func Open(d *store.Data, survivorID, counsellorType, faithPath, mode, priority string, preferredNickname ...string) *store.Session {
	alias := ""
	if len(preferredNickname) > 0 {
		alias = sanitizeNickname(preferredNickname[0])
	}
	if alias == "" {
		if sv := d.Survivors[survivorID]; sv != nil {
			alias = sanitizeNickname(sv.Nickname)
		}
	}
	if alias == "" {
		alias = nickname()
	}
	s := &store.Session{
		ID:             ids.New(),
		SurvivorID:     survivorID,
		Nickname:       alias,
		CounsellorType: counsellorType,
		FaithPath:      faithPath,
		Mode:           mode,
		Status:         "waiting",
		Priority:       priority,
		CreatedAt:      time.Now().UTC(),
	}
	d.Sessions[s.ID] = s
	return s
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
	var out store.Session
	_ = h.st.Update(func(d *store.Data) error {
		out = *Open(d, sid, in.CounsellorType, in.FaithPath, in.Mode, "normal", in.Nickname)
		return nil
	})
	h.hub.Publish(StaffTopic, sse.Event{Type: "session.requested", Data: out})
	httpx.JSON(w, http.StatusCreated, out)
}

func (h *Handler) mine(w http.ResponseWriter, r *http.Request, sid string) {
	out := []store.Session{}
	_ = h.st.Read(func(d *store.Data) error {
		for _, s := range d.Sessions {
			if s.SurvivorID == sid {
				out = append(out, *s)
			}
		}
		return nil
	})
	slices.SortFunc(out, func(a, b store.Session) int { return b.CreatedAt.Compare(a.CreatedAt) })
	httpx.JSON(w, http.StatusOK, out)
}

// own returns a copy of the session if it belongs to this survivor.
func (h *Handler) own(id, sid string) (store.Session, bool) {
	var out store.Session
	err := h.st.Read(func(d *store.Data) error {
		s := d.Sessions[id]
		if s == nil || s.SurvivorID != sid {
			return store.ErrNotFound
		}
		out = *s
		return nil
	})
	return out, err == nil
}

func (h *Handler) get(w http.ResponseWriter, r *http.Request, sid string) {
	s, ok := h.own(r.PathValue("id"), sid)
	if !ok {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	httpx.JSON(w, http.StatusOK, s)
}

func (h *Handler) listMessages(id string) []store.Message {
	out := []store.Message{}
	_ = h.st.Read(func(d *store.Data) error {
		for _, m := range d.Messages[id] {
			out = append(out, *m)
		}
		return nil
	})
	return out
}

func (h *Handler) messages(w http.ResponseWriter, r *http.Request, sid string) {
	id := r.PathValue("id")
	if _, ok := h.own(id, sid); !ok {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	httpx.JSON(w, http.StatusOK, h.listMessages(id))
}

type messageIn struct {
	Kind string `json:"kind"`
	Body string `json:"body"`
}

// post stores a message on a live session and pushes it to both sides.
func (h *Handler) post(w http.ResponseWriter, r *http.Request, id, from string, allowed func(*store.Session) bool) {
	var in messageIn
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
	var out store.Message
	err := h.st.Update(func(d *store.Data) error {
		s := d.Sessions[id]
		if s == nil || !allowed(s) || s.Status == "closed" {
			return store.ErrNotFound
		}
		out = store.Message{ID: ids.New(), SessionID: id, From: from, Kind: in.Kind, Body: in.Body, At: time.Now().UTC()}
		if in.Kind == "text" { // signalling is relayed, never stored
			d.Messages[id] = append(d.Messages[id], &out)
		}
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "session not found or closed")
		return
	}
	h.hub.Publish(Topic(id), sse.Event{Type: "message", Data: out})
	httpx.JSON(w, http.StatusCreated, out)
}

func (h *Handler) send(w http.ResponseWriter, r *http.Request, sid string) {
	h.post(w, r, r.PathValue("id"), "survivor", func(s *store.Session) bool { return s.SurvivorID == sid })
}

func (h *Handler) closeSession(w http.ResponseWriter, id string, allowed func(*store.Session) bool) {
	var out store.Session
	err := h.st.Update(func(d *store.Data) error {
		s := d.Sessions[id]
		if s == nil || !allowed(s) {
			return store.ErrNotFound
		}
		s.Status = "closed"
		out = *s
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	h.hub.Publish(Topic(id), sse.Event{Type: "session.updated", Data: out})
	h.hub.Publish(StaffTopic, sse.Event{Type: "session.updated", Data: out})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) closeBySurvivor(w http.ResponseWriter, r *http.Request, sid string) {
	h.closeSession(w, r.PathValue("id"), func(s *store.Session) bool { return s.SurvivorID == sid })
}

func (h *Handler) events(w http.ResponseWriter, r *http.Request, sid string) {
	id := r.PathValue("id")
	if _, ok := h.own(id, sid); !ok {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	h.hub.Serve(w, r, Topic(id))
}

// --- console side ---

// visible says whether this counsellor may see the session.
func visible(s *store.Session, st store.Staff) bool {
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
	_ = h.st.Update(func(d *store.Data) error {
		d.Staff[st.ID].Online = in.Online
		return nil
	})
	httpx.JSON(w, http.StatusOK, map[string]bool{"online": in.Online})
}

func (h *Handler) staffList(w http.ResponseWriter, r *http.Request, st store.Staff) {
	status := r.URL.Query().Get("status")
	out := []store.Session{}
	_ = h.st.Read(func(d *store.Data) error {
		for _, s := range d.Sessions {
			if visible(s, st) && (status == "" || s.Status == status) {
				out = append(out, *s)
			}
		}
		return nil
	})
	slices.SortFunc(out, func(a, b store.Session) int {
		if a.Priority != b.Priority { // crisis first
			if a.Priority == "crisis" {
				return -1
			}
			return 1
		}
		return a.CreatedAt.Compare(b.CreatedAt)
	})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) accept(w http.ResponseWriter, r *http.Request, st store.Staff) {
	id := r.PathValue("id")
	var out store.Session
	err := h.st.Update(func(d *store.Data) error {
		s := d.Sessions[id]
		if s == nil || s.Status != "waiting" || !visible(s, st) {
			return store.ErrNotFound
		}
		s.Status, s.StaffID, s.StaffName = "active", st.ID, st.DisplayName
		out = *s
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusConflict, "already taken or not found")
		return
	}
	h.hub.Publish(Topic(id), sse.Event{Type: "session.updated", Data: out})
	h.hub.Publish(StaffTopic, sse.Event{Type: "session.updated", Data: out})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) mineAsStaff(id string, st store.Staff) bool {
	err := h.st.Read(func(d *store.Data) error {
		s := d.Sessions[id]
		if s == nil || s.StaffID != st.ID {
			return store.ErrNotFound
		}
		return nil
	})
	return err == nil
}

func (h *Handler) staffMessages(w http.ResponseWriter, r *http.Request, st store.Staff) {
	id := r.PathValue("id")
	if !h.mineAsStaff(id, st) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	httpx.JSON(w, http.StatusOK, h.listMessages(id))
}

func (h *Handler) staffSend(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.post(w, r, r.PathValue("id"), "staff", func(s *store.Session) bool { return s.StaffID == st.ID })
}

func (h *Handler) staffClose(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.closeSession(w, r.PathValue("id"), func(s *store.Session) bool { return s.StaffID == st.ID })
}

func (h *Handler) staffSessionEvents(w http.ResponseWriter, r *http.Request, st store.Staff) {
	id := r.PathValue("id")
	if !h.mineAsStaff(id, st) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	h.hub.Serve(w, r, Topic(id))
}

func (h *Handler) staffEvents(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.hub.Serve(w, r, StaffTopic)
}
