package store

import (
	"context"
	"encoding/json"
	"errors"
	"maps"
	"os"
	"path/filepath"
	"strings"
	"sync"
	"time"
)

// Data is the JSON snapshot format written by the in-memory store (data/mela.json).
// The JSON-to-Postgres importer (cmd/importjson) reads the same format.
type Data struct {
	Survivors      map[string]*Survivor    `json:"survivors"`
	Staff          map[string]*Staff       `json:"staff"`
	Tokens         map[string]string       `json:"tokens"`                   // sha256(token) -> "survivor:<id>" | "staff:<id>"
	TokenExpiresAt map[string]time.Time    `json:"tokenExpiresAt,omitempty"` // only staff tokens expire
	Sessions       map[string]*Session     `json:"sessions"`
	Messages       map[string][]*Message   `json:"messages"` // by session id
	CrisisAlerts   map[string]*CrisisAlert `json:"crisisAlerts"`
	Services       map[string]*Service     `json:"services"`
	Reports        map[string]*Report      `json:"reports"`

	// Owners records which survivor owns each session, report and crisis alert. Those
	// SurvivorID fields are hidden from API responses (json:"-"), so the snapshot stores
	// them here. Snapshots written before this field existed have no owners at all.
	Owners *Owners `json:"owners,omitempty"`
}

// Owners maps record id -> survivor id.
type Owners struct {
	Sessions     map[string]string `json:"sessions"`
	Reports      map[string]string `json:"reports"`
	CrisisAlerts map[string]string `json:"crisisAlerts"`
}

// HasOwners reports whether the snapshot recorded survivor ownership.
func (d *Data) HasOwners() bool { return d.Owners != nil }

func (d *Data) captureOwners() {
	o := &Owners{Sessions: map[string]string{}, Reports: map[string]string{}, CrisisAlerts: map[string]string{}}
	for id, s := range d.Sessions {
		o.Sessions[id] = s.SurvivorID
	}
	for id, r := range d.Reports {
		o.Reports[id] = r.SurvivorID
	}
	for id, a := range d.CrisisAlerts {
		o.CrisisAlerts[id] = a.SurvivorID
	}
	d.Owners = o
}

func (d *Data) applyOwners() {
	if d.Owners == nil {
		return
	}
	for id, s := range d.Sessions {
		s.SurvivorID = d.Owners.Sessions[id]
	}
	for id, r := range d.Reports {
		r.SurvivorID = d.Owners.Reports[id]
	}
	for id, a := range d.CrisisAlerts {
		a.SurvivorID = d.Owners.CrisisAlerts[id]
	}
}

func emptyData() *Data {
	d := &Data{}
	fill(d)
	return d
}

// fill makes sure no map is nil after loading an older snapshot.
func fill(d *Data) {
	if d.Survivors == nil {
		d.Survivors = map[string]*Survivor{}
	}
	if d.Staff == nil {
		d.Staff = map[string]*Staff{}
	}
	if d.Tokens == nil {
		d.Tokens = map[string]string{}
	}
	if d.TokenExpiresAt == nil {
		d.TokenExpiresAt = map[string]time.Time{}
	}
	if d.Sessions == nil {
		d.Sessions = map[string]*Session{}
	}
	if d.Messages == nil {
		d.Messages = map[string][]*Message{}
	}
	if d.CrisisAlerts == nil {
		d.CrisisAlerts = map[string]*CrisisAlert{}
	}
	if d.Services == nil {
		d.Services = map[string]*Service{}
	}
	if d.Reports == nil {
		d.Reports = map[string]*Report{}
	}
}

// LoadSnapshot reads a JSON snapshot. A missing file is os.ErrNotExist.
func LoadSnapshot(path string) (*Data, error) {
	b, err := os.ReadFile(path)
	if err != nil {
		return nil, err
	}
	d := &Data{}
	if err := json.Unmarshal(b, d); err != nil {
		return nil, err
	}
	fill(d)
	d.applyOwners()
	return d, nil
}

// Memory keeps all data in memory and, when path is set, saves a JSON snapshot after
// every change. For local development and tests only: production uses store/postgres.
type Memory struct {
	mu   sync.RWMutex
	path string
	data *Data
}

var _ Store = (*Memory)(nil)

// OpenMemory loads the snapshot at path, or starts empty. An empty path keeps everything in memory.
func OpenMemory(path string) (*Memory, error) {
	m := &Memory{path: path, data: emptyData()}
	if path == "" {
		return m, nil
	}
	d, err := LoadSnapshot(path)
	if errors.Is(err, os.ErrNotExist) {
		return m, nil
	}
	if err != nil {
		return nil, err
	}
	m.data = d
	return m, nil
}

func (m *Memory) read(fn func(d *Data) error) error {
	m.mu.RLock()
	defer m.mu.RUnlock()
	return fn(m.data)
}

// write runs fn under the lock and saves a snapshot if fn succeeds.
// The snapshot is written before the lock is released, so a failed save is reported.
func (m *Memory) write(fn func(d *Data) error) error {
	m.mu.Lock()
	defer m.mu.Unlock()
	if err := fn(m.data); err != nil {
		return err
	}
	return m.save()
}

func (m *Memory) save() error {
	if m.path == "" {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(m.path), 0o700); err != nil {
		return err
	}
	m.data.captureOwners()
	b, err := json.Marshal(m.data)
	if err != nil {
		return err
	}
	tmp := m.path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, m.path)
}

// Ping always succeeds for the in-memory store.
func (m *Memory) Ping(context.Context) error { return nil }

// Close does nothing: every change is already saved.
func (m *Memory) Close() {}

// --- survivors ---

func (m *Memory) CreateSurvivor(_ context.Context, sv Survivor, tokenHash string) error {
	return m.write(func(d *Data) error {
		if d.Survivors[sv.ID] != nil {
			return ErrConflict
		}
		d.Survivors[sv.ID] = &sv
		d.Tokens[tokenHash] = "survivor:" + sv.ID
		return nil
	})
}

func (m *Memory) GetSurvivor(_ context.Context, id string) (Survivor, error) {
	var out Survivor
	err := m.read(func(d *Data) error {
		sv := d.Survivors[id]
		if sv == nil {
			return ErrNotFound
		}
		out = *sv
		return nil
	})
	return out, err
}

func (m *Memory) UpdateSurvivorProfile(_ context.Context, id, nickname, email string, notify bool) error {
	return m.write(func(d *Data) error {
		sv := d.Survivors[id]
		if sv == nil {
			return ErrNotFound
		}
		sv.Nickname, sv.Email, sv.EmailNotifications = nickname, email, notify
		return nil
	})
}

func (m *Memory) OptedInEmails(context.Context) ([]string, error) {
	var out []string
	err := m.read(func(d *Data) error {
		for _, sv := range d.Survivors {
			if sv.EmailNotifications && sv.Email != "" {
				out = append(out, sv.Email)
			}
		}
		return nil
	})
	return out, err
}

// --- tokens ---

func (m *Memory) CreateStaffToken(_ context.Context, tokenHash, staffID string, expiresAt time.Time) error {
	return m.write(func(d *Data) error {
		if d.Staff[staffID] == nil {
			return ErrNotFound
		}
		// Drop expired staff tokens so the map does not grow forever.
		now := time.Now()
		for h, exp := range d.TokenExpiresAt {
			if exp.Before(now) {
				delete(d.Tokens, h)
				delete(d.TokenExpiresAt, h)
			}
		}
		d.Tokens[tokenHash] = "staff:" + staffID
		d.TokenExpiresAt[tokenHash] = expiresAt
		return nil
	})
}

func (m *Memory) LookupToken(_ context.Context, tokenHash string, now time.Time) (Principal, error) {
	var p Principal
	err := m.read(func(d *Data) error {
		who, ok := d.Tokens[tokenHash]
		if !ok {
			return ErrNotFound
		}
		if exp, has := d.TokenExpiresAt[tokenHash]; has && !now.Before(exp) {
			return ErrNotFound
		}
		kind, id, ok := strings.Cut(who, ":")
		if !ok {
			return ErrNotFound
		}
		p = Principal{Kind: kind, ID: id}
		return nil
	})
	return p, err
}

func (m *Memory) DeleteToken(_ context.Context, tokenHash string) error {
	return m.write(func(d *Data) error {
		delete(d.Tokens, tokenHash)
		delete(d.TokenExpiresAt, tokenHash)
		return nil
	})
}

// --- staff ---

func (m *Memory) CountStaff(context.Context) (int, error) {
	var n int
	err := m.read(func(d *Data) error { n = len(d.Staff); return nil })
	return n, err
}

func (m *Memory) CreateStaff(_ context.Context, s Staff) error {
	return m.write(func(d *Data) error {
		if d.Staff[s.ID] != nil {
			return ErrConflict
		}
		for _, o := range d.Staff {
			if o.Username == s.Username {
				return ErrConflict
			}
		}
		if s.ServiceID != "" && d.Services[s.ServiceID] == nil {
			return ErrNotFound
		}
		d.Staff[s.ID] = &s
		return nil
	})
}

func (m *Memory) GetStaff(_ context.Context, id string) (Staff, error) {
	var out Staff
	err := m.read(func(d *Data) error {
		s := d.Staff[id]
		if s == nil {
			return ErrNotFound
		}
		out = *s
		return nil
	})
	return out, err
}

func (m *Memory) GetStaffByUsername(_ context.Context, username string) (Staff, error) {
	var out Staff
	err := m.read(func(d *Data) error {
		for _, s := range d.Staff {
			if s.Username == username {
				out = *s
				return nil
			}
		}
		return ErrNotFound
	})
	return out, err
}

func (m *Memory) SetStaffPasswordHash(_ context.Context, id, hash string) error {
	return m.write(func(d *Data) error {
		s := d.Staff[id]
		if s == nil {
			return ErrNotFound
		}
		s.PasswordHash = hash
		return nil
	})
}

func (m *Memory) SetStaffOnline(_ context.Context, id string, online bool) error {
	return m.write(func(d *Data) error {
		s := d.Staff[id]
		if s == nil {
			return ErrNotFound
		}
		s.Online = online
		return nil
	})
}

func (m *Memory) TherapistOnline(context.Context) (bool, error) {
	var online bool
	err := m.read(func(d *Data) error {
		for _, s := range d.Staff {
			if s.Role == RoleTherapist && s.Online {
				online = true
			}
		}
		return nil
	})
	return online, err
}

// --- services ---

func (m *Memory) UpsertService(_ context.Context, s Service) error {
	return m.write(func(d *Data) error {
		d.Services[s.ID] = &s
		return nil
	})
}

func (m *Memory) ListServices(context.Context) ([]Service, error) {
	out := []Service{}
	err := m.read(func(d *Data) error {
		for _, s := range d.Services {
			out = append(out, *s)
		}
		return nil
	})
	return out, err
}

func (m *Memory) ServiceExists(_ context.Context, id string) (bool, error) {
	var ok bool
	err := m.read(func(d *Data) error { ok = d.Services[id] != nil; return nil })
	return ok, err
}

// --- sessions ---

func (m *Memory) CreateSession(_ context.Context, s Session) error {
	return m.write(func(d *Data) error { return insertSession(d, s) })
}

func insertSession(d *Data, s Session) error {
	if d.Sessions[s.ID] != nil {
		return ErrConflict
	}
	if d.Survivors[s.SurvivorID] == nil {
		return ErrNotFound
	}
	d.Sessions[s.ID] = &s
	return nil
}

func (m *Memory) GetSession(_ context.Context, id string) (Session, error) {
	var out Session
	err := m.read(func(d *Data) error {
		s := d.Sessions[id]
		if s == nil {
			return ErrNotFound
		}
		out = *s
		return nil
	})
	return out, err
}

func (m *Memory) ListSessionsBySurvivor(_ context.Context, survivorID string) ([]Session, error) {
	out := []Session{}
	err := m.read(func(d *Data) error {
		for _, s := range d.Sessions {
			if s.SurvivorID == survivorID {
				out = append(out, *s)
			}
		}
		return nil
	})
	return out, err
}

func (m *Memory) ListSessions(_ context.Context, status string) ([]Session, error) {
	out := []Session{}
	err := m.read(func(d *Data) error {
		for _, s := range d.Sessions {
			if status == "" || s.Status == status {
				out = append(out, *s)
			}
		}
		return nil
	})
	return out, err
}

func (m *Memory) UpdateSession(_ context.Context, id string, fn func(*Session) error) (Session, error) {
	var out Session
	err := m.write(func(d *Data) error {
		s := d.Sessions[id]
		if s == nil {
			return ErrNotFound
		}
		cp := *s
		if err := fn(&cp); err != nil {
			return err
		}
		*s = cp
		out = cp
		return nil
	})
	return out, err
}

func (m *Memory) AddMessage(_ context.Context, msg Message) error {
	return m.write(func(d *Data) error {
		if d.Sessions[msg.SessionID] == nil {
			return ErrNotFound
		}
		d.Messages[msg.SessionID] = append(d.Messages[msg.SessionID], &msg)
		return nil
	})
}

func (m *Memory) ListMessages(_ context.Context, sessionID string) ([]Message, error) {
	out := []Message{}
	err := m.read(func(d *Data) error {
		for _, msg := range d.Messages[sessionID] {
			out = append(out, *msg)
		}
		return nil
	})
	return out, err
}

// --- crisis ---

func (m *Memory) CreateCrisis(_ context.Context, a CrisisAlert, s *Session) error {
	return m.write(func(d *Data) error {
		if d.Survivors[a.SurvivorID] == nil {
			return ErrNotFound
		}
		if s != nil {
			if err := insertSession(d, *s); err != nil {
				return err
			}
		}
		d.CrisisAlerts[a.ID] = copyAlert(a)
		return nil
	})
}

func copyAlert(a CrisisAlert) *CrisisAlert {
	if a.MarkedSafeAt != nil {
		t := *a.MarkedSafeAt
		a.MarkedSafeAt = &t
	}
	if a.FollowedUpAt != nil {
		t := *a.FollowedUpAt
		a.FollowedUpAt = &t
	}
	return &a
}

func (m *Memory) ListCrisisAlerts(context.Context) ([]CrisisAlert, error) {
	out := []CrisisAlert{}
	err := m.read(func(d *Data) error {
		for _, a := range d.CrisisAlerts {
			out = append(out, *copyAlert(*a))
		}
		return nil
	})
	return out, err
}

func (m *Memory) UpdateCrisisAlert(_ context.Context, id string, fn func(*CrisisAlert) error) (CrisisAlert, error) {
	var out CrisisAlert
	err := m.write(func(d *Data) error {
		a := d.CrisisAlerts[id]
		if a == nil {
			return ErrNotFound
		}
		cp := copyAlert(*a)
		if err := fn(cp); err != nil {
			return err
		}
		d.CrisisAlerts[id] = cp
		out = *copyAlert(*cp)
		return nil
	})
	return out, err
}

// --- reports ---

func copyReport(r Report) Report {
	r.Shared = maps.Clone(r.Shared)
	if r.Shared == nil {
		r.Shared = map[string]string{}
	}
	return r
}

func (m *Memory) CreateReport(_ context.Context, r Report) error {
	return m.write(func(d *Data) error {
		if d.Services[r.ServiceID] == nil || d.Survivors[r.SurvivorID] == nil {
			return ErrNotFound
		}
		cp := copyReport(r)
		d.Reports[r.ID] = &cp
		return nil
	})
}

func (m *Memory) listReports(keep func(*Report) bool) ([]Report, error) {
	out := []Report{}
	err := m.read(func(d *Data) error {
		for _, r := range d.Reports {
			if keep(r) {
				out = append(out, copyReport(*r))
			}
		}
		return nil
	})
	return out, err
}

func (m *Memory) ListReportsBySurvivor(_ context.Context, survivorID string) ([]Report, error) {
	return m.listReports(func(r *Report) bool { return r.SurvivorID == survivorID })
}

func (m *Memory) ListReportsByService(_ context.Context, serviceID string) ([]Report, error) {
	return m.listReports(func(r *Report) bool { return r.ServiceID == serviceID })
}

func (m *Memory) UpdateReport(_ context.Context, id string, fn func(*Report) error) (Report, error) {
	var out Report
	err := m.write(func(d *Data) error {
		r := d.Reports[id]
		if r == nil {
			return ErrNotFound
		}
		cp := copyReport(*r)
		if err := fn(&cp); err != nil {
			return err
		}
		stored := copyReport(cp)
		d.Reports[id] = &stored
		out = cp
		return nil
	})
	return out, err
}
