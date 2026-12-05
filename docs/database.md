# Database: PostgreSQL schema and migration

Production data lives in **PostgreSQL** (Render managed database). The Go server connects with
`DATABASE_URL` and applies schema migrations itself at startup.

The in-memory store with a JSON snapshot (`data/mela.json`) still exists for **local development
and tests only**. With `MELA_ENV=production` the server refuses to start without `DATABASE_URL`.

## What was stored before

The old store kept one JSON file with eight maps:

| JSON map | Holds | Relationships |
|---|---|---|
| `services` | Referral services (synthetic) | – |
| `staff` | Counsellors, religious leaders, partner desks | partner → `services` |
| `survivors` | Anonymous accounts: optional nickname, email, email opt-in | – |
| `tokens` | `sha256(token)` → `survivor:<id>` or `staff:<id>` | → `survivors` / `staff` |
| `sessions` | Counselling requests and chats | → `survivors`, → `staff` (once accepted) |
| `messages` | Chat lines, by session id | → `sessions` |
| `crisisAlerts` | "I'm not safe" taps with a 24 h follow-up | → `survivors`, → `sessions` (if a therapist was online) |
| `reports` | Consent-based reports to one service | → `survivors`, → `services` |

### Two defects found in the old snapshot format

These were found while designing the migration. Both are fixed.

1. **Ownership was never saved.** `Session.SurvivorID`, `Report.SurvivorID` and `CrisisAlert.SurvivorID`
   are hidden from API responses with `json:"-"`. The snapshot used the same structs, so the file never
   recorded who owned anything. After a restart, survivors could no longer see their own sessions,
   reports or alerts.
   - **Fix:** the snapshot now has an `owners` section.
   - **Old files:** they have no owner data, so the importer links those records to a placeholder survivor,
     `legacy-unlinked` (see below).
2. **Staff passwords were never saved.** `Staff.Password` was also `json:"-"`. After a restart with a
   data file, no staff account could sign in.
   - **Fix:** passwords are now PBKDF2 hashes in the database.
   - **Missing hashes:** any demo account without one gets the configured password at startup.

## Schema

The migration is `backend/internal/platform/store/postgres/migrations/0001_init.sql`.

```
services ─┬──< staff (partner desks: service_id)
          └──< reports >── survivors ──< sessions ──< messages
                              │            │  └── staff_id → staff (once accepted)
                              │            └──< crisis_alerts.session_id (optional)
                              ├──< crisis_alerts
                              └──< auth_tokens >── staff
```

| Table | Key columns | Notes |
|---|---|---|
| `services` | `id` PK, `kind` CHECK | Seeded synthetic directory |
| `survivors` | `id` PK, `nickname`, `email`, `email_notifications` | No name or phone, ever |
| `staff` | `id` PK, `username` UNIQUE, `password_hash`, `role` CHECK, `service_id` FK | A partner must have a service (CHECK) |
| `auth_tokens` | `token_hash` PK, `survivor_id` FK or `staff_id` FK (exactly one), `expires_at` | Only SHA-256 hashes. Survivor tokens never expire; staff tokens do (12 h default) |
| `sessions` | `id` PK, `survivor_id` FK, `staff_id` FK, CHECKs on type, faith path, mode (`chat`/`audio`: no video), status, priority | Indexed by survivor and status |
| `messages` | `seq` identity PK (send order), `id` UNIQUE, `session_id` FK | Text only: WebRTC signals are relayed, never stored (CHECK `kind = 'text'`) |
| `crisis_alerts` | `id` PK, `survivor_id` FK, `session_id` FK (nullable), timestamps | |
| `reports` | `id` PK, `survivor_id` FK, `service_id` FK, `shared` jsonb, `consent_text` (not empty), status CHECK | Withdraw empties `shared` and keeps the record |
| `schema_migrations` | `version` PK | Applied migrations |

**Deletes:**
- Deleting a survivor removes her tokens, sessions, messages, alerts and reports (`ON DELETE CASCADE`).
- Deleting a staff account removes its tokens and unlinks its sessions (`SET NULL`).
- No endpoint deletes anything today. Retention and deletion policies are still open questions, listed at the end.

**Ids** are the server's random 128-bit hex strings, stored as `text`, so imported records keep their ids.

## Migrations

- Files: `migrations/NNNN_description.sql`, embedded in the binary.
- At startup, `postgres.Migrate` applies each pending file in its own transaction and records it in
  `schema_migrations`.
- A PostgreSQL advisory lock serialises migration, so two instances starting together are safe.
- To change the schema, add a new numbered file. **Never edit an applied migration.**

## Importing an existing JSON snapshot

Only needed if a `data/mela.json` from the old server holds data you want to keep. There was none in
the repository or on the development machine when this was written.

```bash
cd backend
# 1. Optional but recommended: see what would happen (rolls back at the end)
DATABASE_URL='<external database URL>?sslmode=require' go run ./cmd/importjson -from data/mela.json -dry-run
# 2. Import
DATABASE_URL='<external database URL>?sslmode=require' go run ./cmd/importjson -from data/mela.json
```

What the importer does:

1. **Backup first.** It writes `data/mela.json.backup-<UTC time>` (mode 0600), byte for byte, and checks
   it matches. The original file is never changed or deleted.
2. **Applies migrations.**
3. **Imports everything in one transaction.** If any record breaks a constraint, nothing is written,
   and the error names the record id.
4. **Safe to re-run.** Rows whose id already exists are left as they are.
5. **Survivor tokens are kept,** so she keeps her account. **Staff tokens are not imported:** staff sign in again.
6. **Staff are imported without a password hash.** At the next server start, `seed.Apply` sets it from
   `MELA_DEMO_PASSWORD`.
7. **Records whose owner is missing are skipped,** for example a session whose survivor is gone. The
   output lists their ids. It never prints personal data.
8. **Old snapshots without `owners`** (every file the old server wrote): sessions, reports and alerts go
   to the token-less survivor `legacy-unlinked`.
   - Staff and partners still see them, exactly as the old server showed them after a restart.
   - No survivor can sign in as that placeholder.

Tested with a snapshot produced by the old server from `main`: dry run, import, a second import that
changed nothing, her old token still signing her in, and the partner inbox showing the imported report.

## Operations

- **Backups:** Render's managed PostgreSQL has its own backups, and their retention depends on the plan.
  Check the database's Recovery or Backups page before going live. A manual dump:
  `pg_dump "<external URL>" > emye-$(date -u +%F).sql`. Never commit dumps: they contain emails.
- **Rotating the demo staff password:** existing hashes are never overwritten automatically. Run
  `UPDATE staff SET password_hash = '' WHERE id LIKE 'st-%';`, set the new `MELA_DEMO_PASSWORD`, and
  restart. Sign-in tokens issued before stay valid until they expire (12 h by default). To end them now:
  `DELETE FROM auth_tokens WHERE staff_id IS NOT NULL;`
- **Local PostgreSQL for tests:** `MELA_TEST_DATABASE_URL=postgres://user@localhost:5432/mela_test go test ./...`.
  Each test creates and drops its own schema. Never point it at production.

## Open questions (business rules not decided in the code)

- **Retention:** how long to keep closed sessions, messages, withdrawn reports and old crisis alerts.
  Nothing is deleted today.
- **Survivor accounts:** tokens never expire, because the anonymous token is her only identity and there
  is no recovery. Should a "delete my account" endpoint exist (the cascade rules above are ready for it)?
- **Email:** survivor emails are stored in plain text, needed to send notifications. Is encryption at
  the column level required for the pilot (Proclamation 1321/2024)?
