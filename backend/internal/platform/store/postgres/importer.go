package postgres

import (
	"context"
	"errors"
	"fmt"
	"maps"
	"slices"
	"strings"

	"github.com/jackc/pgx/v5"

	"mela/internal/platform/store"
)

// ImportResult counts what an import did, per table.
type ImportResult struct {
	Inserted map[string]int // new rows
	Existing map[string]int // already present (same id): left unchanged
	Skipped  map[string]int // not importable, see Warnings
	Warnings []string       // ids only, never personal data
}

func newImportResult() ImportResult {
	return ImportResult{Inserted: map[string]int{}, Existing: map[string]int{}, Skipped: map[string]int{}}
}

func (r *ImportResult) skip(table, format string, args ...any) {
	r.Skipped[table]++
	r.Warnings = append(r.Warnings, table+": "+fmt.Sprintf(format, args...))
}

// String is a one-line-per-table summary.
func (r ImportResult) String() string {
	var b strings.Builder
	for _, t := range importTables {
		fmt.Fprintf(&b, "%-14s inserted %d, already present %d, skipped %d\n", t, r.Inserted[t], r.Existing[t], r.Skipped[t])
	}
	return b.String()
}

var importTables = []string{"services", "staff", "survivors", "auth_tokens", "sessions", "messages", "crisis_alerts", "reports"}

// errDryRun rolls the import transaction back on purpose.
var errDryRun = errors.New("dry run")

// ImportSnapshot copies a JSON snapshot (store.Data, the old data/mela.json) into the
// database in one transaction: either everything is imported or nothing is.
//
//   - Rows whose id already exists are left as they are, so running it twice is safe.
//   - Staff password hashes are not in snapshots; seed.Apply sets them at the next start.
//   - Survivor tokens are kept (her sessions and reports stay reachable). Staff tokens
//     are not imported: staff sign in again.
//   - Records pointing at a missing owner (for example a session whose survivor is gone)
//     are skipped and listed in Warnings.
//
// With dryRun the transaction is rolled back after counting.
func (s *Store) ImportSnapshot(ctx context.Context, d *store.Data, dryRun bool) (ImportResult, error) {
	res := newImportResult()
	err := s.inTx(ctx, func(tx pgx.Tx) error {
		if err := importSnapshot(ctx, tx, d, &res); err != nil {
			return err
		}
		if dryRun {
			return errDryRun
		}
		return nil
	})
	if errors.Is(err, errDryRun) {
		err = nil
	}
	return res, err
}

func sortedKeys[V any](m map[string]V) []string {
	return slices.Sorted(maps.Keys(m))
}

func insert(ctx context.Context, tx pgx.Tx, res *ImportResult, table, id, sql string, args ...any) error {
	tag, err := tx.Exec(ctx, sql, args...)
	if err != nil {
		return fmt.Errorf("%s %s: %w", table, id, err)
	}
	if tag.RowsAffected() == 0 {
		res.Existing[table]++
	} else {
		res.Inserted[table]++
	}
	return nil
}

// LegacySurvivorID owns records from snapshots written before ownership was saved
// (store.Data.Owners). It has no token, so no survivor can sign in as it; staff and
// partners still see those sessions, alerts and reports, as they did before the import.
const LegacySurvivorID = "legacy-unlinked"

// linkLegacy gives every record without an owner to LegacySurvivorID.
func linkLegacy(d *store.Data, res *ImportResult) {
	n := 0
	for _, s := range d.Sessions {
		if s.SurvivorID == "" {
			s.SurvivorID = LegacySurvivorID
			n++
		}
	}
	for _, r := range d.Reports {
		if r.SurvivorID == "" {
			r.SurvivorID = LegacySurvivorID
			n++
		}
	}
	for _, a := range d.CrisisAlerts {
		if a.SurvivorID == "" {
			a.SurvivorID = LegacySurvivorID
			n++
		}
	}
	if n == 0 {
		return
	}
	if d.Survivors[LegacySurvivorID] == nil {
		d.Survivors[LegacySurvivorID] = &store.Survivor{ID: LegacySurvivorID, CreatedAt: store.Now()}
	}
	res.Warnings = append(res.Warnings, fmt.Sprintf(
		"%d sessions/reports/alerts had no recorded owner (snapshot written before owners were saved): "+
			"linked to survivor %q, visible to staff and partners but not to any survivor", n, LegacySurvivorID))
}

func importSnapshot(ctx context.Context, tx pgx.Tx, d *store.Data, res *ImportResult) error {
	linkLegacy(d, res)
	for _, id := range sortedKeys(d.Services) {
		v := d.Services[id]
		if err := insert(ctx, tx, res, "services", id, `INSERT INTO services (id, name, kind, city, phone, hours, description)
			VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
			id, v.Name, v.Kind, v.City, v.Phone, v.Hours, v.Description); err != nil {
			return err
		}
	}
	for _, id := range sortedKeys(d.Staff) {
		v := d.Staff[id]
		if v.ServiceID != "" && d.Services[v.ServiceID] == nil {
			if ok, err := rowExists(ctx, tx, "services", v.ServiceID); err != nil {
				return err
			} else if !ok {
				res.skip("staff", "%s: service %s does not exist", id, v.ServiceID)
				continue
			}
		}
		if err := insert(ctx, tx, res, "staff", id, `INSERT INTO staff (id, username, password_hash, role, display_name, faith_path, service_id, online)
			VALUES ($1, $2, '', $3, $4, $5, $6, false) ON CONFLICT DO NOTHING`,
			id, v.Username, v.Role, v.DisplayName, v.FaithPath, nullable(v.ServiceID)); err != nil {
			return err
		}
	}
	for _, id := range sortedKeys(d.Survivors) {
		v := d.Survivors[id]
		if err := insert(ctx, tx, res, "survivors", id, `INSERT INTO survivors (id, nickname, email, email_notifications, created_at)
			VALUES ($1, $2, $3, $4, $5) ON CONFLICT (id) DO NOTHING`,
			id, v.Nickname, v.Email, v.EmailNotifications, v.CreatedAt); err != nil {
			return err
		}
	}
	for _, hash := range sortedKeys(d.Tokens) {
		kind, ownerID, _ := strings.Cut(d.Tokens[hash], ":")
		if kind != "survivor" {
			res.skip("auth_tokens", "staff token not imported (staff sign in again)")
			continue
		}
		if d.Survivors[ownerID] == nil {
			res.skip("auth_tokens", "token for missing survivor %s", ownerID)
			continue
		}
		if err := insert(ctx, tx, res, "auth_tokens", "(hash)", `INSERT INTO auth_tokens (token_hash, survivor_id)
			VALUES ($1, $2) ON CONFLICT (token_hash) DO NOTHING`, hash, ownerID); err != nil {
			return err
		}
	}
	staffKnown := func(id string) (bool, error) {
		if id == "" || d.Staff[id] != nil {
			return true, nil
		}
		return rowExists(ctx, tx, "staff", id)
	}
	imported := map[string]bool{} // sessions now in the database
	for _, id := range sortedKeys(d.Sessions) {
		v := d.Sessions[id]
		if d.Survivors[v.SurvivorID] == nil {
			res.skip("sessions", "%s: survivor missing", id)
			continue
		}
		staffID := v.StaffID
		if ok, err := staffKnown(staffID); err != nil {
			return err
		} else if !ok {
			res.Warnings = append(res.Warnings, fmt.Sprintf("sessions: %s: staff %s missing, kept without staff link", id, staffID))
			staffID = ""
		}
		if err := insert(ctx, tx, res, "sessions", id, `INSERT INTO sessions (`+sessionCols+`)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11) ON CONFLICT (id) DO NOTHING`,
			id, v.SurvivorID, v.Nickname, v.CounsellorType, v.FaithPath, v.Mode, v.Status, v.Priority,
			nullable(staffID), v.StaffName, v.CreatedAt); err != nil {
			return err
		}
		imported[id] = true
	}
	for _, sessionID := range sortedKeys(d.Messages) {
		for _, m := range d.Messages[sessionID] { // slice order = send order
			if !imported[sessionID] {
				res.skip("messages", "%s: session %s missing", m.ID, sessionID)
				continue
			}
			if m.Kind != "" && m.Kind != "text" {
				res.skip("messages", "%s: kind %q is never stored", m.ID, m.Kind)
				continue
			}
			if err := insert(ctx, tx, res, "messages", m.ID, `INSERT INTO messages (id, session_id, sender, kind, body, created_at)
				VALUES ($1, $2, $3, 'text', $4, $5) ON CONFLICT (id) DO NOTHING`,
				m.ID, sessionID, m.From, m.Body, m.At); err != nil {
				return err
			}
		}
	}
	for _, id := range sortedKeys(d.CrisisAlerts) {
		v := d.CrisisAlerts[id]
		if d.Survivors[v.SurvivorID] == nil {
			res.skip("crisis_alerts", "%s: survivor missing", id)
			continue
		}
		sessionID := v.SessionID
		if sessionID != "" && !imported[sessionID] {
			res.Warnings = append(res.Warnings, fmt.Sprintf("crisis_alerts: %s: session %s missing, kept without session link", id, sessionID))
			sessionID = ""
		}
		if err := insert(ctx, tx, res, "crisis_alerts", id, `INSERT INTO crisis_alerts (`+alertCols+`)
			VALUES ($1, $2, $3, $4, $5, $6, $7) ON CONFLICT (id) DO NOTHING`,
			id, v.SurvivorID, nullable(sessionID), v.CreatedAt, v.FollowUpDue, v.MarkedSafeAt, v.FollowedUpAt); err != nil {
			return err
		}
	}
	for _, id := range sortedKeys(d.Reports) {
		v := d.Reports[id]
		if d.Survivors[v.SurvivorID] == nil {
			res.skip("reports", "%s: survivor missing", id)
			continue
		}
		if d.Services[v.ServiceID] == nil {
			if ok, err := rowExists(ctx, tx, "services", v.ServiceID); err != nil {
				return err
			} else if !ok {
				res.skip("reports", "%s: service %s missing", id, v.ServiceID)
				continue
			}
		}
		shared, err := sharedJSON(v.Shared)
		if err != nil {
			return err
		}
		if err := insert(ctx, tx, res, "reports", id, `INSERT INTO reports (`+reportCols+`)
			VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10) ON CONFLICT (id) DO NOTHING`,
			id, v.SurvivorID, v.ServiceID, shared, v.ContactPreference, v.ConsentText, v.ConsentAt, v.Status,
			v.CreatedAt, v.UpdatedAt); err != nil {
			return err
		}
	}
	return nil
}

// rowExists checks one of the importer's fixed table names (never user input).
func rowExists(ctx context.Context, tx pgx.Tx, table, id string) (bool, error) {
	var ok bool
	err := tx.QueryRow(ctx, `SELECT EXISTS (SELECT 1 FROM `+pgx.Identifier{table}.Sanitize()+` WHERE id = $1)`, id).Scan(&ok)
	return ok, err
}
