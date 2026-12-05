// Package reports backs "Report when ready": a directory of services, and a report sent to
// exactly one service she picks, only after she has seen and accepted the consent screen.
// The partner console (a one-stop centre) sees only reports sent to its own service.
package reports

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

// Handler serves directory and report routes.
type Handler struct {
	st   store.Store
	hub  *sse.Hub
	auth *auth.Auth
}

// New makes a Handler.
func New(st store.Store, hub *sse.Hub, a *auth.Auth) *Handler {
	return &Handler{st: st, hub: hub, auth: a}
}

func partnerTopic(serviceID string) string { return "partner:" + serviceID }

// errHidden marks a report that exists but may not be changed by this caller.
var errHidden = errors.New("report not available")

// Register adds the routes.
func (h *Handler) Register(mux *http.ServeMux) {
	mux.HandleFunc("GET /api/services", h.services)

	s := h.auth.Survivor
	mux.HandleFunc("POST /api/reports", s(h.create))
	mux.HandleFunc("GET /api/reports/mine", s(h.mine))
	mux.HandleFunc("POST /api/reports/{id}/withdraw", s(h.withdraw))

	p := h.auth.Staff(store.RolePartner)
	mux.HandleFunc("GET /api/partner/reports", p(h.partnerList))
	mux.HandleFunc("POST /api/partner/reports/{id}/status", p(h.partnerStatus))
	mux.HandleFunc("GET /api/partner/events", p(h.partnerEvents))
}

func (h *Handler) services(w http.ResponseWriter, r *http.Request) {
	out, err := h.st.ListServices(r.Context())
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	slices.SortFunc(out, func(a, b store.Service) int {
		return cmp.Or(strings.Compare(a.Name, b.Name), strings.Compare(a.ID, b.ID))
	})
	httpx.JSON(w, http.StatusOK, out)
}

// Contact preferences she can choose.
var contactPreferences = []string{"none", "in_app", "phone_call"}

func newestFirst(out []store.Report) {
	slices.SortFunc(out, func(a, b store.Report) int {
		return cmp.Or(b.CreatedAt.Compare(a.CreatedAt), strings.Compare(a.ID, b.ID))
	})
}

func (h *Handler) create(w http.ResponseWriter, r *http.Request, sid string) {
	var in struct {
		ServiceID         string            `json:"serviceId"`
		Shared            map[string]string `json:"shared"`
		ContactPreference string            `json:"contactPreference"`
		Consent           struct {
			Given bool   `json:"given"`
			Text  string `json:"text"`
		} `json:"consent"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	if !in.Consent.Given || strings.TrimSpace(in.Consent.Text) == "" {
		httpx.Error(w, http.StatusBadRequest, "consent is required, with the exact text she saw")
		return
	}
	if !slices.Contains(contactPreferences, in.ContactPreference) {
		httpx.Error(w, http.StatusBadRequest, "contactPreference must be none, in_app or phone_call")
		return
	}
	if in.Shared == nil {
		in.Shared = map[string]string{}
	}
	now := store.Now()
	out := store.Report{
		ID: ids.New(), SurvivorID: sid, ServiceID: in.ServiceID, Shared: in.Shared,
		ContactPreference: in.ContactPreference, ConsentText: in.Consent.Text, ConsentAt: now,
		Status: "sent", CreatedAt: now, UpdatedAt: now,
	}
	err := h.st.CreateReport(r.Context(), out)
	if errors.Is(err, store.ErrNotFound) {
		httpx.Error(w, http.StatusBadRequest, "unknown service")
		return
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	h.hub.Publish(partnerTopic(out.ServiceID), sse.Event{Type: "report.received", Data: out})
	httpx.JSON(w, http.StatusCreated, out)
}

func (h *Handler) mine(w http.ResponseWriter, r *http.Request, sid string) {
	out, err := h.st.ListReportsBySurvivor(r.Context(), sid)
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	newestFirst(out)
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) update(w http.ResponseWriter, r *http.Request, fn func(*store.Report) error) (store.Report, bool) {
	out, err := h.st.UpdateReport(r.Context(), r.PathValue("id"), fn)
	if errors.Is(err, store.ErrNotFound) || errors.Is(err, errHidden) {
		httpx.Error(w, http.StatusNotFound, "not found")
		return out, false
	}
	if err != nil {
		httpx.Internal(w, r, err)
		return out, false
	}
	return out, true
}

func (h *Handler) withdraw(w http.ResponseWriter, r *http.Request, sid string) {
	out, ok := h.update(w, r, func(rep *store.Report) error {
		if rep.SurvivorID != sid {
			return errHidden
		}
		rep.Status, rep.UpdatedAt = "withdrawn", store.Now()
		rep.Shared = map[string]string{} // her details are removed, the record stays
		return nil
	})
	if !ok {
		return
	}
	h.hub.Publish(partnerTopic(out.ServiceID), sse.Event{Type: "report.updated", Data: out})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) partnerList(w http.ResponseWriter, r *http.Request, st store.Staff) {
	if st.ServiceID == "" { // a partner account must belong to a service
		httpx.JSON(w, http.StatusOK, []store.Report{})
		return
	}
	out, err := h.st.ListReportsByService(r.Context(), st.ServiceID)
	if err != nil {
		httpx.Internal(w, r, err)
		return
	}
	newestFirst(out)
	httpx.JSON(w, http.StatusOK, out)
}

var partnerStatuses = []string{"received", "in_progress", "closed"}

func (h *Handler) partnerStatus(w http.ResponseWriter, r *http.Request, st store.Staff) {
	var in struct {
		Status string `json:"status"`
	}
	if !httpx.Decode(w, r, &in) {
		return
	}
	if !slices.Contains(partnerStatuses, in.Status) {
		httpx.Error(w, http.StatusBadRequest, "status must be received, in_progress or closed")
		return
	}
	out, ok := h.update(w, r, func(rep *store.Report) error {
		if st.ServiceID == "" || rep.ServiceID != st.ServiceID || rep.Status == "withdrawn" {
			return errHidden
		}
		rep.Status, rep.UpdatedAt = in.Status, store.Now()
		return nil
	})
	if !ok {
		return
	}
	// Previously only the response carried the change; publish it so other open partner
	// consoles for the same service stay in sync (same event the withdraw path uses).
	h.hub.Publish(partnerTopic(out.ServiceID), sse.Event{Type: "report.updated", Data: out})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) partnerEvents(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.hub.Serve(w, r, partnerTopic(st.ServiceID))
}
