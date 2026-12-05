// Package seed adds synthetic demo accounts and services on first start.
// Hackathon rule: synthetic data only. Every name here is made up and every phone
// number is a placeholder, not a real service.
package seed

import (
	"os"

	"mela/internal/platform/store"
)

// Apply fills an empty store with demo staff and services.
func Apply(st *store.Store) error {
	pw := os.Getenv("MELA_DEMO_PASSWORD")
	if pw == "" {
		pw = "mela-demo"
	}
	return st.Update(func(d *store.Data) error {
		if len(d.Staff) > 0 {
			return nil
		}
		services := []store.Service{
			{ID: "svc-osc-1", Name: "Demo One-Stop Centre (Addis Ababa)", Kind: "one_stop_centre", City: "Addis Ababa",
				Phone: "000-000-0001", Hours: "Open 24 hours",
				Description: "Medical care, counselling, legal and police support in one place. (Synthetic demo record.)"},
			{ID: "svc-legal-1", Name: "Demo Women's Legal Aid", Kind: "legal_aid", City: "Addis Ababa",
				Phone: "000-000-0002", Hours: "Mon–Fri 8:30–17:30",
				Description: "Free legal advice and court support. (Synthetic demo record.)"},
			{ID: "svc-health-1", Name: "Demo Campus Clinic", Kind: "health", City: "Addis Ababa",
				Phone: "000-000-0003", Hours: "Mon–Sat 8:00–20:00",
				Description: "Confidential health care for students. (Synthetic demo record.)"},
			{ID: "svc-shelter-1", Name: "Demo Safe House", Kind: "shelter", City: "Addis Ababa",
				Phone: "000-000-0004", Hours: "Open 24 hours",
				Description: "Safe temporary housing. (Synthetic demo record.)"},
		}
		for i := range services {
			s := services[i]
			d.Services[s.ID] = &s
		}
		staff := []store.Staff{
			{ID: "st-ther-1", Username: "therapist1", Role: store.RoleTherapist, DisplayName: "Counsellor Selam (demo)"},
			{ID: "st-orth-1", Username: "orthodox1", Role: store.RoleReligious, FaithPath: "orthodox", DisplayName: "Orthodox leader (demo)"},
			{ID: "st-musl-1", Username: "muslim1", Role: store.RoleReligious, FaithPath: "muslim", DisplayName: "Muslim leader (demo)"},
			{ID: "st-prot-1", Username: "protestant1", Role: store.RoleReligious, FaithPath: "protestant", DisplayName: "Protestant leader (demo)"},
			{ID: "st-cath-1", Username: "catholic1", Role: store.RoleReligious, FaithPath: "catholic", DisplayName: "Catholic leader (demo)"},
			{ID: "st-osc-1", Username: "onestop1", Role: store.RolePartner, ServiceID: "svc-osc-1", DisplayName: "Demo One-Stop Centre desk"},
		}
		for i := range staff {
			s := staff[i]
			s.Password = pw
			d.Staff[s.ID] = &s
		}
		return nil
	})
}
