package postgres_test

import (
	"context"
	"os"
	"path/filepath"
	"testing"
	"time"

	"mela/internal/platform/store"
	"mela/internal/platform/store/postgres"
	"mela/internal/platform/store/postgres/pgtest"
	"mela/internal/platform/store/storetest"
)

func TestPostgresContract(t *testing.T) {
	storetest.Run(t, func(t *testing.T) store.Store { return pgtest.New(t) })
}

func TestMigrateIsIdempotent(t *testing.T) {
	st := pgtest.New(t) // already migrated once
	applied, err := st.Migrate(context.Background())
	if err != nil {
		t.Fatal(err)
	}
	if len(applied) != 0 {
		t.Fatalf("second Migrate applied %v, want nothing", applied)
	}
	var n int
	if err := st.Pool().QueryRow(context.Background(), `SELECT count(*) FROM schema_migrations`).Scan(&n); err != nil {
		t.Fatal(err)
	}
	if n < 1 {
		t.Fatalf("schema_migrations has %d rows", n)
	}
}

func TestSchemaRejectsInvalidValues(t *testing.T) {
	st := pgtest.New(t)
	ctx := context.Background()
	if err := st.CreateSurvivor(ctx, store.Survivor{ID: "sv1", CreatedAt: store.Now()}, "h1"); err != nil {
		t.Fatal(err)
	}
	bad := store.Session{ID: "s1", SurvivorID: "sv1", Nickname: "x", CounsellorType: "therapist", FaithPath: "neutral",
		Mode: "video", Status: "waiting", Priority: "normal", CreatedAt: store.Now()}
	if err := st.CreateSession(ctx, bad); err == nil {
		t.Fatal("database accepted mode=video (no video, by design)")
	}
	if err := st.CreateStaff(ctx, store.Staff{ID: "p", Username: "p", Role: store.RolePartner, DisplayName: "P"}); err == nil {
		t.Fatal("database accepted a partner without a service")
	}
}

func snapshot() *store.Data {
	at := time.Date(2026, 11, 30, 10, 0, 0, 0, time.UTC)
	safe := at.Add(time.Hour)
	return &store.Data{
		Services: map[string]*store.Service{"svc-osc-1": {ID: "svc-osc-1", Name: "Demo OSC", Kind: "one_stop_centre"}},
		Staff: map[string]*store.Staff{
			"st-ther-1": {ID: "st-ther-1", Username: "therapist1", Role: store.RoleTherapist, DisplayName: "T", Online: true},
			"st-osc-1":  {ID: "st-osc-1", Username: "onestop1", Role: store.RolePartner, ServiceID: "svc-osc-1", DisplayName: "P"},
		},
		Survivors: map[string]*store.Survivor{
			"sv1": {ID: "sv1", Nickname: "Sena", Email: "sena@example.com", EmailNotifications: true, CreatedAt: at},
		},
		Tokens: map[string]string{"hash-sv1": "survivor:sv1", "hash-staff": "staff:st-ther-1", "hash-orphan": "survivor:gone"},
		Sessions: map[string]*store.Session{
			"s1": {ID: "s1", SurvivorID: "sv1", Nickname: "Sena", CounsellorType: "therapist", FaithPath: "neutral", Mode: "chat",
				Status: "active", Priority: "normal", StaffID: "st-ther-1", StaffName: "T", CreatedAt: at},
			"s-orphan": {ID: "s-orphan", SurvivorID: "gone", Nickname: "x", CounsellorType: "therapist", FaithPath: "neutral",
				Mode: "chat", Status: "waiting", Priority: "normal", CreatedAt: at},
		},
		Messages: map[string][]*store.Message{
			"s1": {
				{ID: "m1", SessionID: "s1", From: "survivor", Kind: "text", Body: "hello", At: at},
				{ID: "m2", SessionID: "s1", From: "staff", Kind: "text", Body: "hi, I am here", At: at},
			},
		},
		CrisisAlerts: map[string]*store.CrisisAlert{
			"a1": {ID: "a1", SurvivorID: "sv1", SessionID: "s1", CreatedAt: at, FollowUpDue: at.Add(24 * time.Hour), MarkedSafeAt: &safe},
		},
		Reports: map[string]*store.Report{
			"r1": {ID: "r1", SurvivorID: "sv1", ServiceID: "svc-osc-1", Shared: map[string]string{"what": "synthetic"},
				ContactPreference: "in_app", ConsentText: "I agree to share", ConsentAt: at, Status: "sent", CreatedAt: at, UpdatedAt: at},
		},
	}
}

func TestImportSnapshot(t *testing.T) {
	st := pgtest.New(t)
	ctx := context.Background()

	dry, err := st.ImportSnapshot(ctx, snapshot(), true)
	if err != nil {
		t.Fatal(err)
	}
	if dry.Inserted["reports"] != 1 {
		t.Fatalf("dry run counted %v", dry.Inserted)
	}
	if n, _ := st.CountStaff(ctx); n != 0 {
		t.Fatal("dry run wrote to the database")
	}

	res, err := st.ImportSnapshot(ctx, snapshot(), false)
	if err != nil {
		t.Fatal(err)
	}
	want := map[string]int{"services": 1, "staff": 2, "survivors": 1, "auth_tokens": 1, "sessions": 1, "messages": 2, "crisis_alerts": 1, "reports": 1}
	for table, n := range want {
		if res.Inserted[table] != n {
			t.Errorf("inserted %s = %d, want %d", table, res.Inserted[table], n)
		}
	}
	if res.Skipped["sessions"] != 1 || res.Skipped["auth_tokens"] != 2 {
		t.Errorf("skipped = %v, want the orphan session and the staff + orphan tokens", res.Skipped)
	}

	// The survivor's old token still works, so her sessions and reports stay reachable.
	p, err := st.LookupToken(ctx, "hash-sv1", time.Now())
	if err != nil || p.ID != "sv1" {
		t.Fatalf("imported survivor token: %+v, %v", p, err)
	}
	if _, err := st.LookupToken(ctx, "hash-staff", time.Now()); err == nil {
		t.Fatal("staff token was imported")
	}
	sv, _ := st.GetSurvivor(ctx, "sv1")
	if sv.Email != "sena@example.com" || !sv.EmailNotifications || sv.Nickname != "Sena" {
		t.Fatalf("survivor = %+v", sv)
	}
	msgs, _ := st.ListMessages(ctx, "s1")
	if len(msgs) != 2 || msgs[0].ID != "m1" || msgs[1].ID != "m2" {
		t.Fatalf("messages = %+v", msgs)
	}
	staff, _ := st.GetStaff(ctx, "st-ther-1")
	if staff.PasswordHash != "" || staff.Online {
		t.Fatalf("imported staff = %+v: hash must be empty (seed sets it) and nobody online", staff)
	}
	alerts, _ := st.ListCrisisAlerts(ctx)
	if len(alerts) != 1 || alerts[0].MarkedSafeAt == nil || alerts[0].SessionID != "s1" {
		t.Fatalf("alerts = %+v", alerts)
	}
	reps, _ := st.ListReportsByService(ctx, "svc-osc-1")
	if len(reps) != 1 || reps[0].Shared["what"] != "synthetic" || reps[0].ConsentText != "I agree to share" {
		t.Fatalf("reports = %+v", reps)
	}

	// Running it again changes nothing.
	again, err := st.ImportSnapshot(ctx, snapshot(), false)
	if err != nil {
		t.Fatal(err)
	}
	for table, n := range again.Inserted {
		if n != 0 {
			t.Errorf("second import inserted %d into %s", n, table)
		}
	}
	if again.Existing["messages"] != 2 || again.Existing["reports"] != 1 {
		t.Errorf("second import existing = %v", again.Existing)
	}
}

func TestImportIsAllOrNothing(t *testing.T) {
	st := pgtest.New(t)
	ctx := context.Background()
	d := snapshot()
	d.Reports["r1"].ContactPreference = "carrier_pigeon" // violates a CHECK constraint
	if _, err := st.ImportSnapshot(ctx, d, false); err == nil {
		t.Fatal("import with an invalid report succeeded")
	}
	if n, _ := st.CountStaff(ctx); n != 0 {
		t.Fatalf("failed import left %d staff rows behind", n)
	}
}

// A snapshot in the format the old server wrote: no owners, no staff passwords.
const legacySnapshot = `{
 "survivors": {"sv1": {"id": "sv1", "createdAt": "2026-11-30T10:00:00Z"}},
 "staff": {"st-osc-1": {"id": "st-osc-1", "username": "onestop1", "role": "partner", "displayName": "P", "serviceId": "svc-osc-1", "online": false}},
 "tokens": {"hash-sv1": "survivor:sv1"},
 "sessions": {"s1": {"id": "s1", "nickname": "Olive-1", "counsellorType": "therapist", "faithPath": "neutral", "mode": "chat", "status": "waiting", "priority": "normal", "createdAt": "2026-11-30T10:00:00Z"}},
 "messages": {},
 "crisisAlerts": {},
 "services": {"svc-osc-1": {"id": "svc-osc-1", "name": "Demo OSC", "kind": "one_stop_centre", "city": "", "phone": "", "hours": "", "description": ""}},
 "reports": {"r1": {"id": "r1", "serviceId": "svc-osc-1", "shared": {"what": "synthetic"}, "contactPreference": "none", "consentText": "ok", "consentAt": "2026-11-30T10:00:00Z", "status": "sent", "createdAt": "2026-11-30T10:00:00Z", "updatedAt": "2026-11-30T10:00:00Z"}}
}`

func TestImportLegacySnapshotWithoutOwners(t *testing.T) {
	path := filepath.Join(t.TempDir(), "mela.json")
	if err := os.WriteFile(path, []byte(legacySnapshot), 0o600); err != nil {
		t.Fatal(err)
	}
	d, err := store.LoadSnapshot(path)
	if err != nil {
		t.Fatal(err)
	}
	if d.HasOwners() {
		t.Fatal("legacy snapshot reported owners")
	}
	st := pgtest.New(t)
	ctx := context.Background()
	res, err := st.ImportSnapshot(ctx, d, false)
	if err != nil {
		t.Fatal(err)
	}
	if res.Inserted["reports"] != 1 || res.Inserted["sessions"] != 1 || len(res.Warnings) == 0 {
		t.Fatalf("result = %+v", res)
	}
	// The partner still sees the report; it belongs to the token-less legacy survivor.
	reps, _ := st.ListReportsByService(ctx, "svc-osc-1")
	if len(reps) != 1 || reps[0].SurvivorID != postgres.LegacySurvivorID {
		t.Fatalf("reports = %+v", reps)
	}
	if mine, _ := st.ListReportsBySurvivor(ctx, "sv1"); len(mine) != 0 {
		t.Fatal("an unowned report was given to a real survivor")
	}
}
