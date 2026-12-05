# Backend audit and API completion: report

Branch `feature/backend-audit-and-api-completion` (from `main` at `2575baf`). Not committed, pushed or
deployed yet.

## Presentation summary (for the team lead)

- **The backend is ready for Render.** It moved from an in-memory JSON file to **PostgreSQL**, with
  migrations that run at startup and a tested importer for old data.
- **The PWA can now run on Vercel against an API on Render.** CORS is limited to
  `https://emye-blond.vercel.app`, set by an environment variable. The PWA reads the API address from
  `NEXT_PUBLIC_API_URL`.
- **Security is stronger:**
  - Staff passwords are hashed.
  - Staff sessions expire, and staff can log out.
  - Login and sign-up are rate-limited.
  - Production refuses to start with the public demo password.
  - Errors no longer leak internals.
  - Database errors are reported, not ignored.
- **Five existing bugs are fixed.** Two of them would have lost data or locked people out after every restart:
  1. Survivors lost their own sessions and reports after a restart.
  2. No staff member could sign in after a restart.
  3. The Supporter page broke the production build.
  4. The Settings and Courses icons broke the production build.
  5. Live chat would have failed across domains without CORS.
- **Tested:**
  - 74 backend tests, each run against both the memory store and a real PostgreSQL 18 database.
  - A real browser run of the production build against the API on a separate origin: 11/11 integration checks.
  - The full frontend regression suite: 56/56.
- **Needs a decision:** data retention, a survivor account-deletion option, email encryption, and
  whether religious leaders should see all crisis alerts. Details at the end.

## A. Repository and architecture

| Part | Stack | Notes |
|---|---|---|
| `backend/` | Go 1.25, standard library + `pgx/v5` | Feature packages (`auth`, `sessions`, `crisis`, `reports`, `notify`) behind one `store.Store` interface |
| Data | PostgreSQL (production), in-memory + JSON (dev/tests) | Both implementations pass the same contract tests |
| Live updates | Server-Sent Events | In process memory: **run one API instance** |
| `web/` | Next.js 16 static export | Calls the API at `NEXT_PUBLIC_API_URL` |
| `console/` | Vite + React | Only Login is built; the other four screens are placeholders (out of scope this phase) |

## B. API inventory (frontend ↔ backend)

| Feature | Endpoints | Status |
|---|---|---|
| Anonymous account, profile | `POST /api/auth/anonymous`, `GET/POST /api/profile` | Implemented and integrated (verified cross-origin in a browser) |
| Talk to someone | `/api/sessions…` (7 routes incl. SSE) | Implemented and integrated (live chat verified both ways) |
| Crisis button | `/api/crisis/status`, `POST /api/crisis`, `/safe` | Implemented and integrated |
| Reporting | `/api/services`, `/api/reports…` | Implemented and integrated |
| Staff console: queue, chat, crisis follow-up, partner inbox | `/api/staff/*`, `/api/partner/*` | Backend implemented and tested; console screens not built (separate phase) |
| Staff email broadcast | `POST /api/staff/notify` | Implemented; no UI. Now documented |
| Staff logout | `POST /api/staff/logout` | **New.** The console's `signOut()` only cleared the browser, so the token stayed valid on the server |
| Health | `GET /api/health` | Now checks the database (Render health check) |
| Courses, learning progress, supporter guide | – | **Bundled in the PWA by decision.** No endpoints |

### What the staff console will need (inspected, not built)
- **Endpoints:** every endpoint its feature cards list already exists and passes its tests.
- **Gaps for the console phase:**
  - **API address:** `console/src/shared/api.ts` has no API base URL. It works same-origin only; add `VITE_API_URL` before hosting it separately.
  - **Logout:** `signOut()` should call `POST /api/staff/logout`.
  - **Expired tokens:** staff tokens now expire after 12 h, so the console should send staff back to Login on a 401.
- **Permissions:**
  - Counsellors (therapist, religious): the queue, chat, crisis list and notify.
  - Partner: its own service's reports only.
  - Survivor tokens are rejected on every staff route.

## C. What changed

**Backend**
- **Storage:** PostgreSQL store and schema (`migrations/0001_init.sql`) with foreign keys and CHECK
  constraints, plus an embedded migration runner with an advisory lock.
- **Atomic updates:** accept, close, withdraw and partner status run read-check-write in one transaction
  (`SELECT … FOR UPDATE`).
- **Crisis:** the crisis alert and its session are created together, or not at all.
- **Import:** `cmd/importjson` imports an old JSON snapshot. It makes a verified backup first, runs in
  one transaction, and is safe to re-run. It also has a dry-run mode.
- **Snapshot fix:** the in-memory store now saves record ownership (the missing ownership was bug 1).
- **Auth:**
  - Staff passwords: PBKDF2-SHA256 with 600k iterations, standard library only.
  - Unknown usernames take the same time to check as wrong passwords.
  - Staff tokens expire (12 h) and logout works.
  - Rate limits: 10 failed logins per username and 20 per address per 15 min; 30 new accounts per address per 10 min.
- **Seeding:**
  - Production requires a strong `MELA_DEMO_PASSWORD`.
  - Demo accounts missing a password hash get one (the cause of bug 2).
- **CORS:** exact-origin allowlist from `MELA_ALLOWED_ORIGINS`. Wildcards are rejected, no credentials.
- **Config:** `PORT` (Render) is honoured, and production requires `DATABASE_URL` and `MELA_ALLOWED_ORIGINS`.
- **Errors:**
  - Every store error is handled, giving a generic 500 with details in the log only. Previously several handlers ignored save errors.
  - Malformed JSON gets a generic `invalid JSON body` message.
  - Email subjects with line breaks are rejected (header injection).
  - Chat messages are limited to 16 KB.
- **Small behaviour changes:**
  - Partner status updates also send a `report.updated` live event.
  - `?status=` must be `waiting`, `active` or `closed`.
  - Login responses include `expiresAt`.
- **Unchanged:** nothing was removed. Every existing route keeps its path, method and response shape.

**Frontend**
- **API address:** `web/src/services/api.ts` uses `NEXT_PUBLIC_API_URL` for fetch and EventSource;
  `web/.env.example` documents it.
- **Supporter page:** `SupporterHomeView.tsx` had five leftover lines from the PR #3 merge using
  variables that no longer exist. They are removed, and the design is unchanged.
- **Icons:** the PR #3 merge also dropped 18 icons from `Icon.tsx` that Settings and Courses use. They are
  restored, and PR #3's `video` icon is kept (only additions).
- **Tests:** `web/tests/supporter-guides.test.mjs`, run with `npm test` (Node's built-in runner, no new dependencies).

**Docs:**
- New: `docs/database.md`, `docs/deploy-render.md`, `render.yaml`, `backend/.env.example`.
- Updated: `docs/API.md`, `backend/README.md`, the root `README.md`, and the learning handoff (records the decision).

## D. Tests and results

| Check | Result |
|---|---|
| `go vet ./...`, `gofmt` | Clean |
| `go test -race ./...` with PostgreSQL 18 | 7 packages pass; 74 tests and subtests, none skipped |
| `go test ./...` without a database | Pass (PostgreSQL tests skip with a message) |
| Store contract suite | Same behaviour from memory and PostgreSQL |
| API tests (memory + PostgreSQL) | Auth and profile, role checks, faith-path visibility, session flow, crisis flow, report consent and partner isolation, notify, CORS, SSE across origins, generic 500s, rate limits, token expiry and logout |
| Mutation check | Breaking the faith-path rule or the CORS allowlist makes the tests fail |
| Real migration | Old server from `main` produced a snapshot. Dry run, import, and re-import (no changes) all worked; her old token still works, the partner sees the imported report, and all backups are byte-identical |
| Production startup guards | Refuses: no `DATABASE_URL`, default password, invalid URL (without echoing it) |
| `npm run typecheck` | Clean (it failed on `main` before the fixes) |
| `npm test` (web) | 4/4 |
| `next build` | Succeeds |
| Browser, cross-origin | 11/11: onboarding and profile, supporter guides, live chat both ways over SSE, safety and reporting directory; no CORS errors |
| Frontend regression suite | 56/56. The supporter section was updated to the PR #3 design |

## E. Render deployment requirements

The steps are in `docs/deploy-render.md`. Summary:
- **Render:** a PostgreSQL database and a Go web service with:
  - Root `backend`, build `go build -o mela ./cmd/server`, start `./mela`.
  - Health check `/api/health`.
  - Env: `MELA_ENV=production`, `DATABASE_URL` (internal URL), `MELA_ALLOWED_ORIGINS=https://emye-blond.vercel.app`,
    `MELA_TRUST_PROXY=true`, `MELA_DEMO_PASSWORD` (12+ chars), optional `SMTP_*`.
- **Vercel:** set `NEXT_PUBLIC_API_URL=https://<service>.onrender.com` and redeploy.
- **One API instance** (SSE and rate limits live in memory).

## F. Remaining issues and open questions

1. **Retention and deletion:** how long to keep messages, closed sessions, withdrawn reports and crisis
   alerts? Should survivors be able to delete their account? The schema's cascades are ready; no rule exists yet.
2. **Email at rest:** stored in plain text, needed for notifications. Is column encryption required for the pilot?
3. **Crisis alert visibility:** religious leaders can list and follow up all crisis alerts, but crisis
   *sessions* go to therapists only. This was kept as found. Is it intended?
4. **Rate limiting behind Render** uses the first `X-Forwarded-For` address. That address is trusted only
   with `MELA_TRUST_PROXY=true`, and the per-username limit still applies. Confirm the header behaviour
   on Render after the first deploy.
5. **Scaling:** SSE is per instance. Running more than one instance needs PostgreSQL `LISTEN/NOTIFY` or similar.
6. **Supporter settings leftover:** Settings still offers "Clear supporter guide progress", but the PR #3
   supporter design no longer tracks progress. Remove the option or bring progress back (product decision; untouched).
7. **README tree:** the folder tree in the root README still shows the old `web/src/features/` layout. Outdated documentation only.
8. **Vercel previews** are not in the CORS allowlist. Add specific preview URLs if needed.
9. **Staff accounts:** there is no admin process. Accounts are seeded demo accounts, and password rotation is a documented SQL step.
