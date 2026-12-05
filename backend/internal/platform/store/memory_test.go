package store_test

import (
	"encoding/json"
	"os"
	"path/filepath"
	"strings"
	"testing"

	"mela/internal/platform/store"
	"mela/internal/platform/store/storetest"
)

func TestMemoryContract(t *testing.T) {
	storetest.Run(t, func(t *testing.T) store.Store {
		m, err := store.OpenMemory("")
		if err != nil {
			t.Fatal(err)
		}
		return m
	})
}

func TestMemorySnapshotRoundTrip(t *testing.T) {
	path := filepath.Join(t.TempDir(), "data", "mela.json")
	storetest.Run(t, func(t *testing.T) store.Store {
		os.Remove(path)
		m, err := store.OpenMemory(path)
		if err != nil {
			t.Fatal(err)
		}
		return m
	})
	// The last sub-test left reports on disk: reopen and read them back.
	m, err := store.OpenMemory(path)
	if err != nil {
		t.Fatal(err)
	}
	got, err := m.ListReportsBySurvivor(t.Context(), "sv1")
	if err != nil || len(got) != 1 || got[0].Status != "withdrawn" {
		t.Fatalf("reopened snapshot: %+v, %v", got, err)
	}
	info, err := os.Stat(path)
	if err != nil {
		t.Fatal(err)
	}
	if info.Mode().Perm() != 0o600 {
		t.Fatalf("snapshot mode = %v, want 0600", info.Mode().Perm())
	}
}

func TestSnapshotKeepsOwnersButAPIJSONHidesThem(t *testing.T) {
	path := filepath.Join(t.TempDir(), "mela.json")
	m, _ := store.OpenMemory(path)
	ctx := t.Context()
	if err := m.CreateSurvivor(ctx, store.Survivor{ID: "sv1", CreatedAt: store.Now()}, "h"); err != nil {
		t.Fatal(err)
	}
	s := store.Session{ID: "s1", SurvivorID: "sv1", Nickname: "x", CounsellorType: "therapist", FaithPath: "neutral",
		Mode: "chat", Status: "waiting", Priority: "normal", CreatedAt: store.Now()}
	if err := m.CreateSession(ctx, s); err != nil {
		t.Fatal(err)
	}
	reopened, _ := store.OpenMemory(path)
	mine, _ := reopened.ListSessionsBySurvivor(ctx, "sv1")
	if len(mine) != 1 {
		t.Fatalf("after restart her sessions = %+v, want 1 (ownership lost)", mine)
	}
	b, _ := json.Marshal(mine[0])
	if strings.Contains(string(b), "sv1") {
		t.Fatalf("API JSON leaks the survivor id: %s", b)
	}
}
