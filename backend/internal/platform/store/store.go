// Package store keeps all data in memory and saves a JSON snapshot to disk after every change.
//
// This is deliberately simple for the hackathon (synthetic data only, one server).
// Every feature package talks to the store only through Read and Update, so moving to
// SQLite or Postgres later means rewriting this package, not the handlers.
package store

import (
	"encoding/json"
	"errors"
	"os"
	"path/filepath"
	"sync"
	"time"
)

// ErrNotFound is returned when a record does not exist or the caller may not see it.
var ErrNotFound = errors.New("not found")

// Survivor stores the account id, chosen chat alias, and optional notification email.
type Survivor struct {
	ID                 string    `json:"id"`
	Nickname           string    `json:"nickname,omitempty"`
	Email              string    `json:"email,omitempty"`
	EmailNotifications bool      `json:"emailNotifications,omitempty"`
	CreatedAt          time.Time `json:"createdAt"`
}

// Staff roles.
const (
	RoleTherapist = "therapist" // licensed psychotherapist / counsellor
	RoleReligious = "religious" // trained, supervised religious leader
	RolePartner   = "partner"   // a referral service such as a one-stop centre
)

// Staff is a counsellor, religious leader or partner-service account (demo accounts are seeded).
type Staff struct {
	ID          string `json:"id"`
	Username    string `json:"username"`
	Password    string `json:"-"` // demo only: replace with bcrypt before any real use
	Role        string `json:"role"`
	DisplayName string `json:"displayName"`
	FaithPath   string `json:"faithPath,omitempty"` // religious leaders only
	ServiceID   string `json:"serviceId,omitempty"` // partners only
	Online      bool   `json:"online"`
}

// Session is a counselling conversation. Modes: "chat" or "audio" (no video).
type Session struct {
	ID             string    `json:"id"`
	SurvivorID     string    `json:"-"`
	Nickname       string    `json:"nickname"`
	CounsellorType string    `json:"counsellorType"` // therapist | religious
	FaithPath      string    `json:"faithPath"`
	Mode           string    `json:"mode"`     // chat | audio
	Status         string    `json:"status"`   // waiting | active | closed
	Priority       string    `json:"priority"` // normal | crisis
	StaffID        string    `json:"staffId,omitempty"`
	StaffName      string    `json:"staffName,omitempty"`
	CreatedAt      time.Time `json:"createdAt"`
}

// Message is one chat line, or a WebRTC signalling payload when Kind is "signal".
type Message struct {
	ID        string    `json:"id"`
	SessionID string    `json:"sessionId"`
	From      string    `json:"from"` // survivor | staff
	Kind      string    `json:"kind"` // text | signal
	Body      string    `json:"body"`
	At        time.Time `json:"at"`
}

// CrisisAlert is created when she taps "I'm not safe right now".
type CrisisAlert struct {
	ID           string     `json:"id"`
	SurvivorID   string     `json:"-"`
	SessionID    string     `json:"sessionId,omitempty"`
	CreatedAt    time.Time  `json:"createdAt"`
	FollowUpDue  time.Time  `json:"followUpDue"`
	MarkedSafeAt *time.Time `json:"markedSafeAt,omitempty"`
	FollowedUpAt *time.Time `json:"followedUpAt,omitempty"`
}

// Service is a referral destination (synthetic in the demo).
type Service struct {
	ID          string `json:"id"`
	Name        string `json:"name"`
	Kind        string `json:"kind"` // one_stop_centre | legal_aid | health | police | shelter
	City        string `json:"city"`
	Phone       string `json:"phone"`
	Hours       string `json:"hours"`
	Description string `json:"description"`
}

// Report is sent to exactly one service she picks, only after explicit consent.
type Report struct {
	ID                string            `json:"id"`
	SurvivorID        string            `json:"-"`
	ServiceID         string            `json:"serviceId"`
	Shared            map[string]string `json:"shared"`
	ContactPreference string            `json:"contactPreference"`
	ConsentText       string            `json:"consentText"`
	ConsentAt         time.Time         `json:"consentAt"`
	Status            string            `json:"status"` // sent | received | in_progress | closed | withdrawn
	CreatedAt         time.Time         `json:"createdAt"`
	UpdatedAt         time.Time         `json:"updatedAt"`
}

// Data is everything the server knows.
type Data struct {
	Survivors    map[string]*Survivor    `json:"survivors"`
	Staff        map[string]*Staff       `json:"staff"`
	Tokens       map[string]string       `json:"tokens"` // sha256(token) -> "survivor:<id>" | "staff:<id>"
	Sessions     map[string]*Session     `json:"sessions"`
	Messages     map[string][]*Message   `json:"messages"` // by session id
	CrisisAlerts map[string]*CrisisAlert `json:"crisisAlerts"`
	Services     map[string]*Service     `json:"services"`
	Reports      map[string]*Report      `json:"reports"`
}

func empty() *Data {
	return &Data{
		Survivors:    map[string]*Survivor{},
		Staff:        map[string]*Staff{},
		Tokens:       map[string]string{},
		Sessions:     map[string]*Session{},
		Messages:     map[string][]*Message{},
		CrisisAlerts: map[string]*CrisisAlert{},
		Services:     map[string]*Service{},
		Reports:      map[string]*Report{},
	}
}

// Store guards Data with a lock.
type Store struct {
	mu   sync.RWMutex
	path string
	data *Data
}

// Open loads the snapshot at path, or starts empty. An empty path keeps everything in memory.
func Open(path string) (*Store, error) {
	s := &Store{path: path, data: empty()}
	if path == "" {
		return s, nil
	}
	b, err := os.ReadFile(path)
	if errors.Is(err, os.ErrNotExist) {
		return s, nil
	}
	if err != nil {
		return nil, err
	}
	if err := json.Unmarshal(b, s.data); err != nil {
		return nil, err
	}
	fill(s.data)
	return s, nil
}

// fill makes sure no map is nil after loading an older snapshot.
func fill(d *Data) {
	e := empty()
	if d.Survivors == nil {
		d.Survivors = e.Survivors
	}
	if d.Staff == nil {
		d.Staff = e.Staff
	}
	if d.Tokens == nil {
		d.Tokens = e.Tokens
	}
	if d.Sessions == nil {
		d.Sessions = e.Sessions
	}
	if d.Messages == nil {
		d.Messages = e.Messages
	}
	if d.CrisisAlerts == nil {
		d.CrisisAlerts = e.CrisisAlerts
	}
	if d.Services == nil {
		d.Services = e.Services
	}
	if d.Reports == nil {
		d.Reports = e.Reports
	}
}

// Read runs fn under a read lock. Do not keep pointers from d after fn returns; copy what you need.
func (s *Store) Read(fn func(d *Data) error) error {
	s.mu.RLock()
	defer s.mu.RUnlock()
	return fn(s.data)
}

// Update runs fn under a write lock and saves a snapshot if fn succeeds.
func (s *Store) Update(fn func(d *Data) error) error {
	s.mu.Lock()
	defer s.mu.Unlock()
	if err := fn(s.data); err != nil {
		return err
	}
	return s.save()
}

func (s *Store) save() error {
	if s.path == "" {
		return nil
	}
	if err := os.MkdirAll(filepath.Dir(s.path), 0o700); err != nil {
		return err
	}
	b, err := json.Marshal(s.data)
	if err != nil {
		return err
	}
	tmp := s.path + ".tmp"
	if err := os.WriteFile(tmp, b, 0o600); err != nil {
		return err
	}
	return os.Rename(tmp, s.path)
}
