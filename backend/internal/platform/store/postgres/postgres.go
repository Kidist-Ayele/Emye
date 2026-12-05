// Package postgres is the production Store, backed by PostgreSQL (DATABASE_URL).
//
// Schema changes live in migrations/NNNN_name.sql. They are embedded in the binary and
// applied in order at startup (Migrate), each in its own transaction, under an advisory
// lock so two instances starting at once cannot apply the same migration twice.
package postgres

import (
	"context"
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"sort"
	"strconv"
	"strings"
	"time"

	"github.com/jackc/pgx/v5"
	"github.com/jackc/pgx/v5/pgconn"
	"github.com/jackc/pgx/v5/pgxpool"

	"mela/internal/platform/store"
)

//go:embed migrations/*.sql
var migrationFiles embed.FS

// migrationLockID is an arbitrary constant for pg_advisory_xact_lock.
const migrationLockID = 72_011_001

// Store implements store.Store on a pgx connection pool.
type Store struct {
	pool *pgxpool.Pool
}

var _ store.Store = (*Store)(nil)

// Open connects to databaseURL and checks the connection. It does not migrate.
func Open(ctx context.Context, databaseURL string) (*Store, error) {
	cfg, err := pgxpool.ParseConfig(databaseURL)
	if err != nil {
		// Do not wrap err: it can echo parts of the URL, including the password.
		return nil, errors.New("DATABASE_URL is not a valid PostgreSQL connection string")
	}
	pool, err := pgxpool.NewWithConfig(ctx, cfg)
	if err != nil {
		return nil, fmt.Errorf("connect to database: %w", err)
	}
	pingCtx, cancel := context.WithTimeout(ctx, 10*time.Second)
	defer cancel()
	if err := pool.Ping(pingCtx); err != nil {
		pool.Close()
		return nil, fmt.Errorf("connect to database: %w", err)
	}
	return &Store{pool: pool}, nil
}

// Pool exposes the pool for the importer and tests.
func (s *Store) Pool() *pgxpool.Pool { return s.pool }

// Ping checks the database connection.
func (s *Store) Ping(ctx context.Context) error { return s.pool.Ping(ctx) }

// Close closes the pool.
func (s *Store) Close() { s.pool.Close() }

type migration struct {
	version int
	name    string
	sql     string
}

func loadMigrations() ([]migration, error) {
	entries, err := fs.ReadDir(migrationFiles, "migrations")
	if err != nil {
		return nil, err
	}
	var out []migration
	seen := map[int]string{}
	for _, e := range entries {
		name := e.Name()
		num, _, ok := strings.Cut(name, "_")
		v, err := strconv.Atoi(num)
		if !ok || err != nil || v <= 0 || !strings.HasSuffix(name, ".sql") {
			return nil, fmt.Errorf("migration %q: name must look like 0001_description.sql", name)
		}
		if prev, dup := seen[v]; dup {
			return nil, fmt.Errorf("migrations %q and %q share version %d", prev, name, v)
		}
		seen[v] = name
		b, err := migrationFiles.ReadFile("migrations/" + name)
		if err != nil {
			return nil, err
		}
		out = append(out, migration{version: v, name: name, sql: string(b)})
	}
	sort.Slice(out, func(i, j int) bool { return out[i].version < out[j].version })
	return out, nil
}

// Migrate applies every migration that has not been applied yet and returns their names.
func (s *Store) Migrate(ctx context.Context) ([]string, error) {
	ms, err := loadMigrations()
	if err != nil {
		return nil, err
	}
	if _, err := s.pool.Exec(ctx, `CREATE TABLE IF NOT EXISTS schema_migrations (
		version    integer PRIMARY KEY,
		name       text NOT NULL,
		applied_at timestamptz NOT NULL DEFAULT now())`); err != nil {
		return nil, fmt.Errorf("create schema_migrations: %w", err)
	}
	var applied []string
	for _, m := range ms {
		done, err := s.applyOne(ctx, m)
		if err != nil {
			return applied, fmt.Errorf("migration %s: %w", m.name, err)
		}
		if done {
			applied = append(applied, m.name)
		}
	}
	return applied, nil
}

func (s *Store) applyOne(ctx context.Context, m migration) (bool, error) {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return false, err
	}
	defer tx.Rollback(ctx) //nolint:errcheck // no-op after commit
	if _, err := tx.Exec(ctx, `SELECT pg_advisory_xact_lock($1)`, migrationLockID); err != nil {
		return false, err
	}
	var exists bool
	if err := tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM schema_migrations WHERE version = $1)`, m.version).Scan(&exists); err != nil {
		return false, err
	}
	if exists {
		return false, nil
	}
	if _, err := tx.Exec(ctx, m.sql); err != nil {
		return false, err
	}
	if _, err := tx.Exec(ctx, `INSERT INTO schema_migrations (version, name) VALUES ($1, $2)`, m.version, m.name); err != nil {
		return false, err
	}
	return true, tx.Commit(ctx)
}

// --- helpers ---

func notFound(err error) error {
	if errors.Is(err, pgx.ErrNoRows) {
		return store.ErrNotFound
	}
	return err
}

// classify maps constraint violations to store errors.
func classify(err error) error {
	var pgErr *pgconn.PgError
	if errors.As(err, &pgErr) {
		switch pgErr.Code {
		case "23505": // unique_violation
			return store.ErrConflict
		case "23503": // foreign_key_violation
			return store.ErrNotFound
		}
	}
	return err
}

func nullable(s string) *string {
	if s == "" {
		return nil
	}
	return &s
}

func utcPtr(t *time.Time) *time.Time {
	if t == nil {
		return nil
	}
	u := t.UTC()
	return &u
}

func deref(s *string) string {
	if s == nil {
		return ""
	}
	return *s
}

func execOne(ctx context.Context, q interface {
	Exec(context.Context, string, ...any) (pgconn.CommandTag, error)
}, sql string, args ...any) error {
	tag, err := q.Exec(ctx, sql, args...)
	if err != nil {
		return classify(err)
	}
	if tag.RowsAffected() == 0 {
		return store.ErrNotFound
	}
	return nil
}

// inTx runs fn in a transaction and commits if it returns nil.
func (s *Store) inTx(ctx context.Context, fn func(tx pgx.Tx) error) error {
	tx, err := s.pool.Begin(ctx)
	if err != nil {
		return err
	}
	defer tx.Rollback(ctx) //nolint:errcheck // no-op after commit
	if err := fn(tx); err != nil {
		return err
	}
	return tx.Commit(ctx)
}

// --- survivors ---

func (s *Store) CreateSurvivor(ctx context.Context, sv store.Survivor, tokenHash string) error {
	return s.inTx(ctx, func(tx pgx.Tx) error {
		if _, err := tx.Exec(ctx, `INSERT INTO survivors (id, nickname, email, email_notifications, created_at)
			VALUES ($1, $2, $3, $4, $5)`, sv.ID, sv.Nickname, sv.Email, sv.EmailNotifications, sv.CreatedAt); err != nil {
			return classify(err)
		}
		if _, err := tx.Exec(ctx, `INSERT INTO auth_tokens (token_hash, survivor_id) VALUES ($1, $2)`, tokenHash, sv.ID); err != nil {
			return classify(err)
		}
		return nil
	})
}

func (s *Store) GetSurvivor(ctx context.Context, id string) (store.Survivor, error) {
	var sv store.Survivor
	err := s.pool.QueryRow(ctx, `SELECT id, nickname, email, email_notifications, created_at FROM survivors WHERE id = $1`, id).
		Scan(&sv.ID, &sv.Nickname, &sv.Email, &sv.EmailNotifications, &sv.CreatedAt)
	sv.CreatedAt = sv.CreatedAt.UTC()
	return sv, notFound(err)
}

func (s *Store) UpdateSurvivorProfile(ctx context.Context, id, nickname, email string, notify bool) error {
	return execOne(ctx, s.pool, `UPDATE survivors SET nickname = $2, email = $3, email_notifications = $4 WHERE id = $1`,
		id, nickname, email, notify)
}

func (s *Store) OptedInEmails(ctx context.Context) ([]string, error) {
	rows, err := s.pool.Query(ctx, `SELECT email FROM survivors WHERE email_notifications AND email <> ''`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, pgx.RowTo[string])
}

// --- tokens ---

func (s *Store) CreateStaffToken(ctx context.Context, tokenHash, staffID string, expiresAt time.Time) error {
	return s.inTx(ctx, func(tx pgx.Tx) error {
		// Drop expired staff tokens so the table does not grow forever.
		if _, err := tx.Exec(ctx, `DELETE FROM auth_tokens WHERE expires_at IS NOT NULL AND expires_at <= now()`); err != nil {
			return err
		}
		_, err := tx.Exec(ctx, `INSERT INTO auth_tokens (token_hash, staff_id, expires_at) VALUES ($1, $2, $3)`,
			tokenHash, staffID, expiresAt)
		return classify(err)
	})
}

func (s *Store) LookupToken(ctx context.Context, tokenHash string, now time.Time) (store.Principal, error) {
	var survivorID, staffID *string
	err := s.pool.QueryRow(ctx, `SELECT survivor_id, staff_id FROM auth_tokens
		WHERE token_hash = $1 AND (expires_at IS NULL OR expires_at > $2)`, tokenHash, now).Scan(&survivorID, &staffID)
	if err != nil {
		return store.Principal{}, notFound(err)
	}
	if survivorID != nil {
		return store.Principal{Kind: "survivor", ID: *survivorID}, nil
	}
	return store.Principal{Kind: "staff", ID: deref(staffID)}, nil
}

func (s *Store) DeleteToken(ctx context.Context, tokenHash string) error {
	_, err := s.pool.Exec(ctx, `DELETE FROM auth_tokens WHERE token_hash = $1`, tokenHash)
	return err
}

// --- staff ---

const staffCols = `id, username, password_hash, role, display_name, faith_path, service_id, online`

func scanStaff(row pgx.Row) (store.Staff, error) {
	var st store.Staff
	var serviceID *string
	err := row.Scan(&st.ID, &st.Username, &st.PasswordHash, &st.Role, &st.DisplayName, &st.FaithPath, &serviceID, &st.Online)
	st.ServiceID = deref(serviceID)
	return st, notFound(err)
}

func (s *Store) CountStaff(ctx context.Context) (int, error) {
	var n int
	err := s.pool.QueryRow(ctx, `SELECT count(*) FROM staff`).Scan(&n)
	return n, err
}

func (s *Store) CreateStaff(ctx context.Context, st store.Staff) error {
	_, err := s.pool.Exec(ctx, `INSERT INTO staff (`+staffCols+`) VALUES ($1, $2, $3, $4, $5, $6, $7, $8)`,
		st.ID, st.Username, st.PasswordHash, st.Role, st.DisplayName, st.FaithPath, nullable(st.ServiceID), st.Online)
	return classify(err)
}

func (s *Store) GetStaff(ctx context.Context, id string) (store.Staff, error) {
	return scanStaff(s.pool.QueryRow(ctx, `SELECT `+staffCols+` FROM staff WHERE id = $1`, id))
}

func (s *Store) GetStaffByUsername(ctx context.Context, username string) (store.Staff, error) {
	return scanStaff(s.pool.QueryRow(ctx, `SELECT `+staffCols+` FROM staff WHERE username = $1`, username))
}

func (s *Store) SetStaffPasswordHash(ctx context.Context, id, hash string) error {
	return execOne(ctx, s.pool, `UPDATE staff SET password_hash = $2 WHERE id = $1`, id, hash)
}

func (s *Store) SetStaffOnline(ctx context.Context, id string, online bool) error {
	return execOne(ctx, s.pool, `UPDATE staff SET online = $2 WHERE id = $1`, id, online)
}

func (s *Store) TherapistOnline(ctx context.Context) (bool, error) {
	var online bool
	err := s.pool.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM staff WHERE role = 'therapist' AND online)`).Scan(&online)
	return online, err
}

// --- services ---

func (s *Store) UpsertService(ctx context.Context, sv store.Service) error {
	_, err := s.pool.Exec(ctx, `INSERT INTO services (id, name, kind, city, phone, hours, description)
		VALUES ($1, $2, $3, $4, $5, $6, $7)
		ON CONFLICT (id) DO UPDATE SET name = EXCLUDED.name, kind = EXCLUDED.kind, city = EXCLUDED.city,
			phone = EXCLUDED.phone, hours = EXCLUDED.hours, description = EXCLUDED.description`,
		sv.ID, sv.Name, sv.Kind, sv.City, sv.Phone, sv.Hours, sv.Description)
	return classify(err)
}

func (s *Store) ListServices(ctx context.Context) ([]store.Service, error) {
	rows, err := s.pool.Query(ctx, `SELECT id, name, kind, city, phone, hours, description FROM services`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(r pgx.CollectableRow) (store.Service, error) {
		var sv store.Service
		err := r.Scan(&sv.ID, &sv.Name, &sv.Kind, &sv.City, &sv.Phone, &sv.Hours, &sv.Description)
		return sv, err
	})
}

func (s *Store) ServiceExists(ctx context.Context, id string) (bool, error) {
	var ok bool
	err := s.pool.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM services WHERE id = $1)`, id).Scan(&ok)
	return ok, err
}

// --- sessions ---

const sessionCols = `id, survivor_id, nickname, counsellor_type, faith_path, mode, status, priority, staff_id, staff_name, created_at`

func scanSession(row pgx.Row) (store.Session, error) {
	var se store.Session
	var staffID *string
	err := row.Scan(&se.ID, &se.SurvivorID, &se.Nickname, &se.CounsellorType, &se.FaithPath, &se.Mode,
		&se.Status, &se.Priority, &staffID, &se.StaffName, &se.CreatedAt)
	se.StaffID = deref(staffID)
	se.CreatedAt = se.CreatedAt.UTC()
	return se, notFound(err)
}

func collectSessions(rows pgx.Rows, err error) ([]store.Session, error) {
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(r pgx.CollectableRow) (store.Session, error) { return scanSession(r) })
}

func insertSession(ctx context.Context, tx pgx.Tx, se store.Session) error {
	_, err := tx.Exec(ctx, `INSERT INTO sessions (`+sessionCols+`) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
		se.ID, se.SurvivorID, se.Nickname, se.CounsellorType, se.FaithPath, se.Mode, se.Status, se.Priority,
		nullable(se.StaffID), se.StaffName, se.CreatedAt)
	return classify(err)
}

func (s *Store) CreateSession(ctx context.Context, se store.Session) error {
	return s.inTx(ctx, func(tx pgx.Tx) error { return insertSession(ctx, tx, se) })
}

func (s *Store) GetSession(ctx context.Context, id string) (store.Session, error) {
	return scanSession(s.pool.QueryRow(ctx, `SELECT `+sessionCols+` FROM sessions WHERE id = $1`, id))
}

func (s *Store) ListSessionsBySurvivor(ctx context.Context, survivorID string) ([]store.Session, error) {
	return collectSessions(s.pool.Query(ctx, `SELECT `+sessionCols+` FROM sessions WHERE survivor_id = $1`, survivorID))
}

func (s *Store) ListSessions(ctx context.Context, status string) ([]store.Session, error) {
	return collectSessions(s.pool.Query(ctx, `SELECT `+sessionCols+` FROM sessions WHERE $1 = '' OR status = $1`, status))
}

func (s *Store) UpdateSession(ctx context.Context, id string, fn func(*store.Session) error) (store.Session, error) {
	var out store.Session
	err := s.inTx(ctx, func(tx pgx.Tx) error {
		se, err := scanSession(tx.QueryRow(ctx, `SELECT `+sessionCols+` FROM sessions WHERE id = $1 FOR UPDATE`, id))
		if err != nil {
			return err
		}
		if err := fn(&se); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE sessions SET nickname = $2, status = $3, priority = $4, staff_id = $5, staff_name = $6
			WHERE id = $1`, id, se.Nickname, se.Status, se.Priority, nullable(se.StaffID), se.StaffName); err != nil {
			return classify(err)
		}
		out = se
		return nil
	})
	return out, err
}

func (s *Store) AddMessage(ctx context.Context, m store.Message) error {
	_, err := s.pool.Exec(ctx, `INSERT INTO messages (id, session_id, sender, kind, body, created_at) VALUES ($1, $2, $3, $4, $5, $6)`,
		m.ID, m.SessionID, m.From, m.Kind, m.Body, m.At)
	return classify(err)
}

func (s *Store) ListMessages(ctx context.Context, sessionID string) ([]store.Message, error) {
	rows, err := s.pool.Query(ctx, `SELECT id, session_id, sender, kind, body, created_at FROM messages
		WHERE session_id = $1 ORDER BY seq`, sessionID)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(r pgx.CollectableRow) (store.Message, error) {
		var m store.Message
		err := r.Scan(&m.ID, &m.SessionID, &m.From, &m.Kind, &m.Body, &m.At)
		m.At = m.At.UTC()
		return m, err
	})
}

// --- crisis ---

const alertCols = `id, survivor_id, session_id, created_at, follow_up_due, marked_safe_at, followed_up_at`

func scanAlert(row pgx.Row) (store.CrisisAlert, error) {
	var a store.CrisisAlert
	var sessionID *string
	err := row.Scan(&a.ID, &a.SurvivorID, &sessionID, &a.CreatedAt, &a.FollowUpDue, &a.MarkedSafeAt, &a.FollowedUpAt)
	a.SessionID = deref(sessionID)
	a.CreatedAt, a.FollowUpDue = a.CreatedAt.UTC(), a.FollowUpDue.UTC()
	a.MarkedSafeAt, a.FollowedUpAt = utcPtr(a.MarkedSafeAt), utcPtr(a.FollowedUpAt)
	return a, notFound(err)
}

func (s *Store) CreateCrisis(ctx context.Context, a store.CrisisAlert, se *store.Session) error {
	return s.inTx(ctx, func(tx pgx.Tx) error {
		if se != nil {
			if err := insertSession(ctx, tx, *se); err != nil {
				return err
			}
		}
		_, err := tx.Exec(ctx, `INSERT INTO crisis_alerts (`+alertCols+`) VALUES ($1, $2, $3, $4, $5, $6, $7)`,
			a.ID, a.SurvivorID, nullable(a.SessionID), a.CreatedAt, a.FollowUpDue, a.MarkedSafeAt, a.FollowedUpAt)
		return classify(err)
	})
}

func (s *Store) ListCrisisAlerts(ctx context.Context) ([]store.CrisisAlert, error) {
	rows, err := s.pool.Query(ctx, `SELECT `+alertCols+` FROM crisis_alerts`)
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(r pgx.CollectableRow) (store.CrisisAlert, error) { return scanAlert(r) })
}

func (s *Store) UpdateCrisisAlert(ctx context.Context, id string, fn func(*store.CrisisAlert) error) (store.CrisisAlert, error) {
	var out store.CrisisAlert
	err := s.inTx(ctx, func(tx pgx.Tx) error {
		a, err := scanAlert(tx.QueryRow(ctx, `SELECT `+alertCols+` FROM crisis_alerts WHERE id = $1 FOR UPDATE`, id))
		if err != nil {
			return err
		}
		if err := fn(&a); err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE crisis_alerts SET marked_safe_at = $2, followed_up_at = $3 WHERE id = $1`,
			id, a.MarkedSafeAt, a.FollowedUpAt); err != nil {
			return err
		}
		out = a
		return nil
	})
	return out, err
}

// --- reports ---

const reportCols = `id, survivor_id, service_id, shared, contact_preference, consent_text, consent_at, status, created_at, updated_at`

func scanReport(row pgx.Row) (store.Report, error) {
	var r store.Report
	var shared []byte
	err := row.Scan(&r.ID, &r.SurvivorID, &r.ServiceID, &shared, &r.ContactPreference, &r.ConsentText,
		&r.ConsentAt, &r.Status, &r.CreatedAt, &r.UpdatedAt)
	if err != nil {
		return r, notFound(err)
	}
	r.ConsentAt, r.CreatedAt, r.UpdatedAt = r.ConsentAt.UTC(), r.CreatedAt.UTC(), r.UpdatedAt.UTC()
	r.Shared = map[string]string{}
	if err := json.Unmarshal(shared, &r.Shared); err != nil {
		return r, fmt.Errorf("report %s: decode shared: %w", r.ID, err)
	}
	return r, nil
}

func sharedJSON(m map[string]string) ([]byte, error) {
	if m == nil {
		m = map[string]string{}
	}
	return json.Marshal(m)
}

func collectReports(rows pgx.Rows, err error) ([]store.Report, error) {
	if err != nil {
		return nil, err
	}
	return pgx.CollectRows(rows, func(r pgx.CollectableRow) (store.Report, error) { return scanReport(r) })
}

func (s *Store) CreateReport(ctx context.Context, r store.Report) error {
	shared, err := sharedJSON(r.Shared)
	if err != nil {
		return err
	}
	_, err = s.pool.Exec(ctx, `INSERT INTO reports (`+reportCols+`) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10)`,
		r.ID, r.SurvivorID, r.ServiceID, shared, r.ContactPreference, r.ConsentText, r.ConsentAt, r.Status, r.CreatedAt, r.UpdatedAt)
	return classify(err)
}

func (s *Store) ListReportsBySurvivor(ctx context.Context, survivorID string) ([]store.Report, error) {
	return collectReports(s.pool.Query(ctx, `SELECT `+reportCols+` FROM reports WHERE survivor_id = $1`, survivorID))
}

func (s *Store) ListReportsByService(ctx context.Context, serviceID string) ([]store.Report, error) {
	return collectReports(s.pool.Query(ctx, `SELECT `+reportCols+` FROM reports WHERE service_id = $1`, serviceID))
}

func (s *Store) UpdateReport(ctx context.Context, id string, fn func(*store.Report) error) (store.Report, error) {
	var out store.Report
	err := s.inTx(ctx, func(tx pgx.Tx) error {
		r, err := scanReport(tx.QueryRow(ctx, `SELECT `+reportCols+` FROM reports WHERE id = $1 FOR UPDATE`, id))
		if err != nil {
			return err
		}
		if err := fn(&r); err != nil {
			return err
		}
		shared, err := sharedJSON(r.Shared)
		if err != nil {
			return err
		}
		if _, err := tx.Exec(ctx, `UPDATE reports SET shared = $2, status = $3, updated_at = $4 WHERE id = $1`,
			id, shared, r.Status, r.UpdatedAt); err != nil {
			return classify(err)
		}
		out = r
		return nil
	})
	return out, err
}
