package seed_test

import (
	"context"
	"testing"

	"mela/internal/auth"
	"mela/internal/platform/store"
	"mela/internal/seed"
)

func TestProductionRefusesWeakPasswords(t *testing.T) {
	st, _ := store.OpenMemory("")
	for _, pw := range []string{"", seed.DefaultDemoPassword, "short"} {
		if err := seed.Apply(context.Background(), st, seed.Options{Password: pw, Production: true}); err == nil {
			t.Fatalf("production accepted password %q", pw)
		}
	}
	if n, _ := st.CountStaff(context.Background()); n != 0 {
		t.Fatal("refused seed still created staff")
	}
}

func TestSeedOnceAndRepairMissingHashes(t *testing.T) {
	auth.PasswordIterations = 1000
	ctx := context.Background()
	st, _ := store.OpenMemory("")
	opts := seed.Options{Password: "a-long-demo-password", Production: true}
	if err := seed.Apply(ctx, st, opts); err != nil {
		t.Fatal(err)
	}
	s, _ := st.GetStaffByUsername(ctx, "therapist1")
	if !auth.CheckPassword(s.PasswordHash, "a-long-demo-password") {
		t.Fatal("seeded staff cannot sign in with the configured password")
	}
	// An imported account has no hash: the next start gives it one; existing hashes stay.
	_ = st.SetStaffPasswordHash(ctx, "st-osc-1", "")
	if err := seed.Apply(ctx, st, seed.Options{Password: "another-long-password", Production: true}); err != nil {
		t.Fatal(err)
	}
	p, _ := st.GetStaffByUsername(ctx, "onestop1")
	again, _ := st.GetStaffByUsername(ctx, "therapist1")
	if !auth.CheckPassword(p.PasswordHash, "another-long-password") || again.PasswordHash != s.PasswordHash {
		t.Fatal("seed must fill missing hashes and keep existing ones")
	}
	if n, _ := st.CountStaff(ctx); n != len(seed.Staff) {
		t.Fatalf("staff count = %d after second seed", n)
	}
}
