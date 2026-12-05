// Package store defines Mela's data model and the Store interface every handler uses.
//
// Two implementations exist:
//   - store/postgres: PostgreSQL, used in production (DATABASE_URL).
//   - Memory (this package): in-memory with an optional JSON snapshot, for local
//     development and tests. It is also the format the JSON-to-Postgres importer reads.
//
// Handlers never see SQL or maps. Updates that read, check and change a record go
// through the UpdateX(id, fn) methods, which run fn atomically (row lock in Postgres,
// mutex in memory). If fn returns an error nothing is saved.
package store

import (
	"context"
	"errors"
	"time"
)

// ErrNotFound is returned when a record does not exist or the caller may not see it.
var ErrNotFound = errors.New("not found")

// ErrConflict is returned when a unique value (for example a staff username) is taken.
var ErrConflict = errors.New("conflict")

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
	ID           string `json:"id"`
	Username     string `json:"username"`
	PasswordHash string `json:"-"` // PBKDF2 (internal/auth/password.go); never sent to clients
	Role         string `json:"role"`
	DisplayName  string `json:"displayName"`
	FaithPath    string `json:"faithPath,omitempty"` // religious leaders only
	ServiceID    string `json:"serviceId,omitempty"` // partners only
	Online       bool   `json:"online"`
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
// Only "text" messages are stored; signals are relayed live.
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

// Now is the current time in UTC, rounded to the microsecond PostgreSQL stores, so a value
// returned when a record is created equals the value read back later.
func Now() time.Time { return time.Now().UTC().Truncate(time.Microsecond) }

// Principal is who a bearer token belongs to.
type Principal struct {
	Kind string // "survivor" | "staff"
	ID   string
}

// Store is everything the handlers need from persistence.
type Store interface {
	Ping(ctx context.Context) error
	Close()

	// Survivors. CreateSurvivor also stores the hash of her bearer token (it never expires:
	// the anonymous token is her only identity, see docs/database.md).
	CreateSurvivor(ctx context.Context, sv Survivor, tokenHash string) error
	GetSurvivor(ctx context.Context, id string) (Survivor, error)
	UpdateSurvivorProfile(ctx context.Context, id, nickname, email string, emailNotifications bool) error
	OptedInEmails(ctx context.Context) ([]string, error)

	// Tokens. LookupToken ignores tokens whose expiry is before now.
	CreateStaffToken(ctx context.Context, tokenHash, staffID string, expiresAt time.Time) error
	LookupToken(ctx context.Context, tokenHash string, now time.Time) (Principal, error)
	DeleteToken(ctx context.Context, tokenHash string) error

	// Staff.
	CountStaff(ctx context.Context) (int, error)
	CreateStaff(ctx context.Context, s Staff) error
	GetStaff(ctx context.Context, id string) (Staff, error)
	GetStaffByUsername(ctx context.Context, username string) (Staff, error)
	SetStaffPasswordHash(ctx context.Context, id, hash string) error
	SetStaffOnline(ctx context.Context, id string, online bool) error
	TherapistOnline(ctx context.Context) (bool, error)

	// Referral services.
	UpsertService(ctx context.Context, s Service) error
	ListServices(ctx context.Context) ([]Service, error)
	ServiceExists(ctx context.Context, id string) (bool, error)

	// Sessions and messages.
	CreateSession(ctx context.Context, s Session) error
	GetSession(ctx context.Context, id string) (Session, error)
	ListSessionsBySurvivor(ctx context.Context, survivorID string) ([]Session, error)
	ListSessions(ctx context.Context, status string) ([]Session, error) // status "" = all
	UpdateSession(ctx context.Context, id string, fn func(*Session) error) (Session, error)
	AddMessage(ctx context.Context, m Message) error
	ListMessages(ctx context.Context, sessionID string) ([]Message, error)

	// Crisis. CreateCrisis stores the alert and, when s is not nil, its crisis session together.
	CreateCrisis(ctx context.Context, a CrisisAlert, s *Session) error
	ListCrisisAlerts(ctx context.Context) ([]CrisisAlert, error)
	UpdateCrisisAlert(ctx context.Context, id string, fn func(*CrisisAlert) error) (CrisisAlert, error)

	// Reports. CreateReport returns ErrNotFound when the service does not exist.
	CreateReport(ctx context.Context, r Report) error
	ListReportsBySurvivor(ctx context.Context, survivorID string) ([]Report, error)
	ListReportsByService(ctx context.Context, serviceID string) ([]Report, error)
	UpdateReport(ctx context.Context, id string, fn func(*Report) error) (Report, error)
}
