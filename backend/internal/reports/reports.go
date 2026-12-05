// Package reports backs "Report when ready": a directory of services, and a report sent to
// exactly one service she picks, only after she has seen and accepted the consent screen.
// The partner console (a one-stop centre) sees only reports sent to its own service.
package reports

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

// Handler serves directory and report routes.
type Handler struct {
	st   *store.Store
	hub  *sse.Hub
	auth *auth.Auth
}

// New makes a Handler.
func New(st *store.Store, hub *sse.Hub, a *auth.Auth) *Handler {
	return &Handler{st: st, hub: hub, auth: a}
}

func partnerTopic(serviceID string) string { return "partner:" + serviceID }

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
	out := []store.Service{}
	_ = h.st.Read(func(d *store.Data) error {
		for _, s := range d.Services {
			out = append(out, *s)
		}
		return nil
	})
	slices.SortFunc(out, func(a, b store.Service) int { return strings.Compare(a.Name, b.Name) })
	httpx.JSON(w, http.StatusOK, out)
}

// Contact preferences she can choose.
var contactPreferences = []string{"none", "in_app", "phone_call"}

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
	now := time.Now().UTC()
	var out store.Report
	err := h.st.Update(func(d *store.Data) error {
		if d.Services[in.ServiceID] == nil {
			return store.ErrNotFound
		}
		out = store.Report{
			ID: ids.New(), SurvivorID: sid, ServiceID: in.ServiceID, Shared: in.Shared,
			ContactPreference: in.ContactPreference, ConsentText: in.Consent.Text, ConsentAt: now,
			Status: "sent", CreatedAt: now, UpdatedAt: now,
		}
		d.Reports[out.ID] = &out
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusBadRequest, "unknown service")
		return
	}
	h.hub.Publish(partnerTopic(out.ServiceID), sse.Event{Type: "report.received", Data: out})
	httpx.JSON(w, http.StatusCreated, out)
}

func (h *Handler) mine(w http.ResponseWriter, r *http.Request, sid string) {
	out := []store.Report{}
	_ = h.st.Read(func(d *store.Data) error {
		for _, rep := range d.Reports {
			if rep.SurvivorID == sid {
				out = append(out, *rep)
			}
		}
		return nil
	})
	slices.SortFunc(out, func(a, b store.Report) int { return b.CreatedAt.Compare(a.CreatedAt) })
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) withdraw(w http.ResponseWriter, r *http.Request, sid string) {
	var out store.Report
	err := h.st.Update(func(d *store.Data) error {
		rep := d.Reports[r.PathValue("id")]
		if rep == nil || rep.SurvivorID != sid {
			return store.ErrNotFound
		}
		rep.Status, rep.UpdatedAt = "withdrawn", time.Now().UTC()
		rep.Shared = map[string]string{} // her details are removed, the record stays
		out = *rep
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	h.hub.Publish(partnerTopic(out.ServiceID), sse.Event{Type: "report.updated", Data: out})
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) partnerList(w http.ResponseWriter, r *http.Request, st store.Staff) {
	out := []store.Report{}
	_ = h.st.Read(func(d *store.Data) error {
		for _, rep := range d.Reports {
			if rep.ServiceID == st.ServiceID {
				out = append(out, *rep)
			}
		}
		return nil
	})
	slices.SortFunc(out, func(a, b store.Report) int { return b.CreatedAt.Compare(a.CreatedAt) })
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
	var out store.Report
	err := h.st.Update(func(d *store.Data) error {
		rep := d.Reports[r.PathValue("id")]
		if rep == nil || rep.ServiceID != st.ServiceID || rep.Status == "withdrawn" {
			return store.ErrNotFound
		}
		rep.Status, rep.UpdatedAt = in.Status, time.Now().UTC()
		out = *rep
		return nil
	})
	if err != nil {
		httpx.Error(w, http.StatusNotFound, "not found")
		return
	}
	httpx.JSON(w, http.StatusOK, out)
}

func (h *Handler) partnerEvents(w http.ResponseWriter, r *http.Request, st store.Staff) {
	h.hub.Serve(w, r, partnerTopic(st.ServiceID))
}
