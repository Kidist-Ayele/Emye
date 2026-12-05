// Package seed adds synthetic demo accounts and services on first start.
// Hackathon rule: synthetic data only. Every name here is made up and every phone
// number is a placeholder, not a real service.
package seed

import (
	"context"
	"errors"
	"fmt"

	"mela/internal/auth"
	"mela/internal/platform/store"
)

// DefaultDemoPassword is used only outside production when MELA_DEMO_PASSWORD is not set.
// It is published in the README, so production refuses it.
const DefaultDemoPassword = "mela-demo"

// MinProductionPasswordLen is the shortest MELA_DEMO_PASSWORD accepted in production.
const MinProductionPasswordLen = 12

// Options control seeding.
type Options struct {
	Password   string // MELA_DEMO_PASSWORD; "" = DefaultDemoPassword (not allowed in production)
	Production bool
}

// Password returns the demo staff password to use, or an error when it is not safe for production.
func (o Options) password() (string, error) {
	pw := o.Password
	if pw == "" {
		if o.Production {
			return "", errors.New("MELA_DEMO_PASSWORD must be set in production (the default demo password is public)")
		}
		return DefaultDemoPassword, nil
	}
	if o.Production && (pw == DefaultDemoPassword || len(pw) < MinProductionPasswordLen) {
		return "", fmt.Errorf("MELA_DEMO_PASSWORD must be at least %d characters and not the public default", MinProductionPasswordLen)
	}
	return pw, nil
}

// Services are the synthetic referral services.
var Services = []store.Service{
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

// Staff are the demo staff accounts (passwords are set from Options).
var Staff = []store.Staff{
	{ID: "st-ther-1", Username: "therapist1", Role: store.RoleTherapist, DisplayName: "Counsellor Selam (demo)"},
	{ID: "st-orth-1", Username: "orthodox1", Role: store.RoleReligious, FaithPath: "orthodox", DisplayName: "Orthodox leader (demo)"},
	{ID: "st-musl-1", Username: "muslim1", Role: store.RoleReligious, FaithPath: "muslim", DisplayName: "Muslim leader (demo)"},
	{ID: "st-prot-1", Username: "protestant1", Role: store.RoleReligious, FaithPath: "protestant", DisplayName: "Protestant leader (demo)"},
	{ID: "st-cath-1", Username: "catholic1", Role: store.RoleReligious, FaithPath: "catholic", DisplayName: "Catholic leader (demo)"},
	{ID: "st-osc-1", Username: "onestop1", Role: store.RolePartner, ServiceID: "svc-osc-1", DisplayName: "Demo One-Stop Centre desk"},
}

// Apply fills an empty store with demo services and staff. On every start it also gives
// any demo account without a password hash (for example one imported from a JSON
// snapshot, which never contains passwords) the configured password.
// Existing hashes are never replaced; see docs/database.md to rotate the password.
func Apply(ctx context.Context, st store.Store, opts Options) error {
	pw, err := opts.password()
	if err != nil {
		return err
	}
	n, err := st.CountStaff(ctx)
	if err != nil {
		return err
	}
	if n == 0 {
		for _, s := range Services {
			if err := st.UpsertService(ctx, s); err != nil {
				return fmt.Errorf("seed service %s: %w", s.ID, err)
			}
		}
	}
	for _, s := range Staff {
		existing, err := st.GetStaff(ctx, s.ID)
		switch {
		case errors.Is(err, store.ErrNotFound):
			if n > 0 {
				continue // staff already seeded or imported: do not re-add removed accounts
			}
			if s.PasswordHash, err = auth.HashPassword(pw); err != nil {
				return err
			}
			if err := st.CreateStaff(ctx, s); err != nil {
				return fmt.Errorf("seed staff %s: %w", s.Username, err)
			}
		case err != nil:
			return err
		case existing.PasswordHash == "":
			hash, err := auth.HashPassword(pw)
			if err != nil {
				return err
			}
			if err := st.SetStaffPasswordHash(ctx, s.ID, hash); err != nil {
				return fmt.Errorf("set password for %s: %w", s.Username, err)
			}
		}
	}
	return nil
}
