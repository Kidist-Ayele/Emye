// Package storetest is a contract test suite every store.Store implementation must pass,
// so the in-memory development store and PostgreSQL behave the same.
package storetest

import (
	"context"
	"errors"
	"testing"
	"time"

	"mela/internal/platform/store"
)

// Run runs the suite. newStore must return an empty store for each call.
func Run(t *testing.T, newStore func(t *testing.T) store.Store) {
	t.Run("survivors and tokens", func(t *testing.T) { survivors(t, newStore(t)) })
	t.Run("staff tokens expire and can be deleted", func(t *testing.T) { staffTokens(t, newStore(t)) })
	t.Run("staff", func(t *testing.T) { staff(t, newStore(t)) })
	t.Run("sessions and messages", func(t *testing.T) { sessions(t, newStore(t)) })
	t.Run("crisis", func(t *testing.T) { crisis(t, newStore(t)) })
	t.Run("reports", func(t *testing.T) { reports(t, newStore(t)) })
}

var ctx = context.Background()

func must(t *testing.T, err error) {
	t.Helper()
	if err != nil {
		t.Fatal(err)
	}
}

func wantErr(t *testing.T, err, want error) {
	t.Helper()
	if !errors.Is(err, want) {
		t.Fatalf("err = %v, want %v", err, want)
	}
}

func survivor(t *testing.T, st store.Store, id string) store.Survivor {
	t.Helper()
	sv := store.Survivor{ID: id, CreatedAt: store.Now()}
	must(t, st.CreateSurvivor(ctx, sv, "hash-"+id))
	return sv
}

func service(t *testing.T, st store.Store, id string) {
	t.Helper()
	must(t, st.UpsertService(ctx, store.Service{ID: id, Name: "Service " + id, Kind: "health", City: "Addis Ababa"}))
}

func survivors(t *testing.T, st store.Store) {
	sv := survivor(t, st, "sv1")
	got, err := st.GetSurvivor(ctx, "sv1")
	must(t, err)
	if !got.CreatedAt.Equal(sv.CreatedAt) || got.ID != "sv1" {
		t.Fatalf("GetSurvivor = %+v, want %+v", got, sv)
	}
	if got.CreatedAt.Location() != time.UTC {
		t.Fatalf("CreatedAt location = %v, want UTC", got.CreatedAt.Location())
	}
	_, err = st.GetSurvivor(ctx, "nobody")
	wantErr(t, err, store.ErrNotFound)

	p, err := st.LookupToken(ctx, "hash-sv1", time.Now().Add(100*365*24*time.Hour))
	must(t, err)
	if p != (store.Principal{Kind: "survivor", ID: "sv1"}) {
		t.Fatalf("LookupToken = %+v (survivor tokens must never expire)", p)
	}
	_, err = st.LookupToken(ctx, "unknown", time.Now())
	wantErr(t, err, store.ErrNotFound)

	must(t, st.UpdateSurvivorProfile(ctx, "sv1", "Sena", "sena@example.com", true))
	wantErr(t, st.UpdateSurvivorProfile(ctx, "nobody", "x", "y", false), store.ErrNotFound)
	survivor(t, st, "sv2")
	must(t, st.UpdateSurvivorProfile(ctx, "sv2", "Abeba", "abeba@example.com", false))
	emails, err := st.OptedInEmails(ctx)
	must(t, err)
	if len(emails) != 1 || emails[0] != "sena@example.com" {
		t.Fatalf("OptedInEmails = %v, want only the opted-in address", emails)
	}
}

func seedStaff(t *testing.T, st store.Store) {
	t.Helper()
	service(t, st, "svc1")
	for _, s := range []store.Staff{
		{ID: "t1", Username: "therapist1", PasswordHash: "h", Role: store.RoleTherapist, DisplayName: "T"},
		{ID: "r1", Username: "orthodox1", Role: store.RoleReligious, FaithPath: "orthodox", DisplayName: "R"},
		{ID: "p1", Username: "partner1", Role: store.RolePartner, ServiceID: "svc1", DisplayName: "P"},
	} {
		must(t, st.CreateStaff(ctx, s))
	}
}

func staffTokens(t *testing.T, st store.Store) {
	seedStaff(t, st)
	now := store.Now()
	must(t, st.CreateStaffToken(ctx, "tok", "t1", now.Add(time.Hour)))
	p, err := st.LookupToken(ctx, "tok", now)
	must(t, err)
	if p != (store.Principal{Kind: "staff", ID: "t1"}) {
		t.Fatalf("LookupToken = %+v", p)
	}
	_, err = st.LookupToken(ctx, "tok", now.Add(time.Hour))
	wantErr(t, err, store.ErrNotFound) // expired exactly at expiresAt

	must(t, st.DeleteToken(ctx, "tok"))
	_, err = st.LookupToken(ctx, "tok", now)
	wantErr(t, err, store.ErrNotFound)
	wantErr(t, st.CreateStaffToken(ctx, "tok2", "nobody", now.Add(time.Hour)), store.ErrNotFound)
}

func staff(t *testing.T, st store.Store) {
	n, err := st.CountStaff(ctx)
	must(t, err)
	if n != 0 {
		t.Fatalf("CountStaff on empty store = %d", n)
	}
	seedStaff(t, st)
	if n, _ = st.CountStaff(ctx); n != 3 {
		t.Fatalf("CountStaff = %d, want 3", n)
	}
	wantErr(t, st.CreateStaff(ctx, store.Staff{ID: "t2", Username: "therapist1", Role: store.RoleTherapist, DisplayName: "dup"}), store.ErrConflict)

	s, err := st.GetStaffByUsername(ctx, "partner1")
	must(t, err)
	if s.ID != "p1" || s.ServiceID != "svc1" || s.Role != store.RolePartner {
		t.Fatalf("GetStaffByUsername = %+v", s)
	}
	_, err = st.GetStaffByUsername(ctx, "nobody")
	wantErr(t, err, store.ErrNotFound)

	must(t, st.SetStaffPasswordHash(ctx, "r1", "newhash"))
	if s, _ = st.GetStaff(ctx, "r1"); s.PasswordHash != "newhash" || s.FaithPath != "orthodox" {
		t.Fatalf("after SetStaffPasswordHash: %+v", s)
	}
	wantErr(t, st.SetStaffPasswordHash(ctx, "nobody", "x"), store.ErrNotFound)

	online, err := st.TherapistOnline(ctx)
	must(t, err)
	if online {
		t.Fatal("TherapistOnline before anyone is online")
	}
	must(t, st.SetStaffOnline(ctx, "r1", true))
	if online, _ = st.TherapistOnline(ctx); online {
		t.Fatal("a religious leader online must not count as a therapist")
	}
	must(t, st.SetStaffOnline(ctx, "t1", true))
	if online, _ = st.TherapistOnline(ctx); !online {
		t.Fatal("TherapistOnline = false after therapist went online")
	}

	ok, err := st.ServiceExists(ctx, "svc1")
	must(t, err)
	if ok2, _ := st.ServiceExists(ctx, "nope"); !ok || ok2 {
		t.Fatalf("ServiceExists = %v/%v", ok, ok2)
	}
	must(t, st.UpsertService(ctx, store.Service{ID: "svc1", Name: "Renamed", Kind: "health"}))
	list, err := st.ListServices(ctx)
	must(t, err)
	if len(list) != 1 || list[0].Name != "Renamed" {
		t.Fatalf("ListServices after upsert = %+v", list)
	}
}

func newSession(id, survivorID, status string) store.Session {
	return store.Session{ID: id, SurvivorID: survivorID, Nickname: "Olive-1", CounsellorType: store.RoleTherapist,
		FaithPath: "neutral", Mode: "chat", Status: status, Priority: "normal", CreatedAt: store.Now()}
}

func sessions(t *testing.T, st store.Store) {
	seedStaff(t, st)
	survivor(t, st, "sv1")
	survivor(t, st, "sv2")
	must(t, st.CreateSession(ctx, newSession("s1", "sv1", "waiting")))
	must(t, st.CreateSession(ctx, newSession("s2", "sv2", "waiting")))
	wantErr(t, st.CreateSession(ctx, newSession("s3", "nobody", "waiting")), store.ErrNotFound)

	mine, err := st.ListSessionsBySurvivor(ctx, "sv1")
	must(t, err)
	if len(mine) != 1 || mine[0].ID != "s1" || mine[0].SurvivorID != "sv1" {
		t.Fatalf("ListSessionsBySurvivor = %+v", mine)
	}

	accepted, err := st.UpdateSession(ctx, "s1", func(s *store.Session) error {
		s.Status, s.StaffID, s.StaffName = "active", "t1", "T"
		return nil
	})
	must(t, err)
	if accepted.Status != "active" || accepted.StaffID != "t1" {
		t.Fatalf("UpdateSession = %+v", accepted)
	}
	// A failing fn changes nothing.
	boom := errors.New("boom")
	_, err = st.UpdateSession(ctx, "s1", func(s *store.Session) error { s.Status = "closed"; return boom })
	wantErr(t, err, boom)
	if got, _ := st.GetSession(ctx, "s1"); got.Status != "active" || got.StaffID != "t1" {
		t.Fatalf("session changed by failed update: %+v", got)
	}
	_, err = st.UpdateSession(ctx, "nope", func(*store.Session) error { return nil })
	wantErr(t, err, store.ErrNotFound)

	waiting, err := st.ListSessions(ctx, "waiting")
	must(t, err)
	all, err := st.ListSessions(ctx, "")
	must(t, err)
	if len(waiting) != 1 || waiting[0].ID != "s2" || len(all) != 2 {
		t.Fatalf("ListSessions waiting=%+v all=%d", waiting, len(all))
	}

	for i, body := range []string{"first", "second", "third"} {
		from := []string{"survivor", "staff", "survivor"}[i]
		must(t, st.AddMessage(ctx, store.Message{ID: "m" + body, SessionID: "s1", From: from, Kind: "text", Body: body, At: store.Now()}))
	}
	wantErr(t, st.AddMessage(ctx, store.Message{ID: "mx", SessionID: "nope", From: "staff", Kind: "text", Body: "x", At: store.Now()}), store.ErrNotFound)
	msgs, err := st.ListMessages(ctx, "s1")
	must(t, err)
	if len(msgs) != 3 || msgs[0].Body != "first" || msgs[1].Body != "second" || msgs[2].Body != "third" || msgs[1].From != "staff" {
		t.Fatalf("ListMessages = %+v (must keep send order)", msgs)
	}
	if empty, _ := st.ListMessages(ctx, "s2"); len(empty) != 0 || empty == nil {
		t.Fatalf("ListMessages for a session without messages = %#v, want empty non-nil", empty)
	}
}

func crisis(t *testing.T, st store.Store) {
	seedStaff(t, st)
	survivor(t, st, "sv1")
	now := store.Now()
	s := newSession("cs1", "sv1", "waiting")
	s.Priority = "crisis"
	must(t, st.CreateCrisis(ctx, store.CrisisAlert{ID: "a1", SurvivorID: "sv1", SessionID: "cs1", CreatedAt: now, FollowUpDue: now.Add(24 * time.Hour)}, &s))
	must(t, st.CreateCrisis(ctx, store.CrisisAlert{ID: "a2", SurvivorID: "sv1", CreatedAt: now, FollowUpDue: now.Add(24 * time.Hour)}, nil))
	if got, err := st.GetSession(ctx, "cs1"); err != nil || got.Priority != "crisis" {
		t.Fatalf("crisis session = %+v, %v", got, err)
	}

	// Alert and session are stored together or not at all.
	dup := newSession("cs1", "sv1", "waiting") // id already used: the session insert fails
	if err := st.CreateCrisis(ctx, store.CrisisAlert{ID: "a3", SurvivorID: "sv1", SessionID: "cs1", CreatedAt: now, FollowUpDue: now}, &dup); err == nil {
		t.Fatal("CreateCrisis with a duplicate session id succeeded")
	}
	list, err := st.ListCrisisAlerts(ctx)
	must(t, err)
	if len(list) != 2 {
		t.Fatalf("ListCrisisAlerts = %d alerts, want 2 (failed CreateCrisis must store nothing)", len(list))
	}

	got, err := st.UpdateCrisisAlert(ctx, "a1", func(a *store.CrisisAlert) error {
		at := store.Now()
		a.FollowedUpAt = &at
		return nil
	})
	must(t, err)
	if got.FollowedUpAt == nil || got.SessionID != "cs1" || got.SurvivorID != "sv1" {
		t.Fatalf("UpdateCrisisAlert = %+v", got)
	}
	_, err = st.UpdateCrisisAlert(ctx, "nope", func(*store.CrisisAlert) error { return nil })
	wantErr(t, err, store.ErrNotFound)
}

func reports(t *testing.T, st store.Store) {
	seedStaff(t, st)
	service(t, st, "svc2")
	survivor(t, st, "sv1")
	now := store.Now()
	rep := store.Report{ID: "r1", SurvivorID: "sv1", ServiceID: "svc1", Shared: map[string]string{"what": "synthetic"},
		ContactPreference: "in_app", ConsentText: "I agree", ConsentAt: now, Status: "sent", CreatedAt: now, UpdatedAt: now}
	must(t, st.CreateReport(ctx, rep))
	bad := rep
	bad.ID, bad.ServiceID = "r2", "missing"
	wantErr(t, st.CreateReport(ctx, bad), store.ErrNotFound)

	mine, err := st.ListReportsBySurvivor(ctx, "sv1")
	must(t, err)
	if len(mine) != 1 || mine[0].Shared["what"] != "synthetic" || mine[0].ConsentText != "I agree" || !mine[0].ConsentAt.Equal(now) {
		t.Fatalf("ListReportsBySurvivor = %+v", mine)
	}
	// Changing the returned map must not change the stored report.
	mine[0].Shared["what"] = "changed"
	if again, _ := st.ListReportsBySurvivor(ctx, "sv1"); again[0].Shared["what"] != "synthetic" {
		t.Fatal("store returned a shared map that aliases its own data")
	}
	if other, _ := st.ListReportsByService(ctx, "svc2"); len(other) != 0 {
		t.Fatalf("ListReportsByService(svc2) = %+v, want none", other)
	}

	out, err := st.UpdateReport(ctx, "r1", func(r *store.Report) error {
		r.Status, r.Shared, r.UpdatedAt = "withdrawn", map[string]string{}, store.Now()
		return nil
	})
	must(t, err)
	if out.Status != "withdrawn" || len(out.Shared) != 0 {
		t.Fatalf("UpdateReport = %+v", out)
	}
	byService, err := st.ListReportsByService(ctx, "svc1")
	must(t, err)
	if len(byService) != 1 || byService[0].Status != "withdrawn" || len(byService[0].Shared) != 0 || byService[0].Shared == nil {
		t.Fatalf("after withdraw: %+v", byService)
	}
}
