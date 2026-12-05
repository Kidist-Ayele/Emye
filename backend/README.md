# Mela backend (Go + PostgreSQL)

```bash
go run ./cmd/server                  # :8080, in-memory dev store saved to data/mela.json
go run ./cmd/server -data ""         # memory only (fresh demo every start)
DATABASE_URL=postgres://... go run ./cmd/server   # PostgreSQL (migrations run at startup)
go vet ./... && go test ./...        # before every PR
MELA_TEST_DATABASE_URL=postgres://user@localhost:5432/mela_test go test ./...   # also run the PostgreSQL tests
```

Configuration is all environment variables, listed with placeholders in [.env.example](.env.example).
Flags `-addr`, `-data`, `-web` and `-console` still work. Deployment: [docs/deploy-render.md](../docs/deploy-render.md).
Database and migration: [docs/database.md](../docs/database.md).

## Layout

| Package | What |
|---|---|
| `cmd/server` | Entry point: config, store, seed, HTTP server |
| `cmd/importjson` | One-off import of an old `data/mela.json` into PostgreSQL (with backup) |
| `internal/app` | Wires every route and the middleware into one handler. The API tests use it too |
| `internal/config` | Flags and environment, with production checks |
| `internal/auth` | Anonymous survivor tokens, profile, staff login and logout, PBKDF2 passwords, role checks, rate limits |
| `internal/sessions`, `crisis`, `reports`, `notify` | Features |
| `internal/platform/store` | `Store` interface, data types, and the in-memory dev store |
| `internal/platform/store/postgres` | PostgreSQL store, embedded migrations, snapshot importer |
| `internal/platform/httpx` | JSON helpers, logging, security headers, CORS, panic recovery |
| `internal/platform/ratelimit`, `sse`, `ids` | Rate limiting, live events, random ids and tokens |

## Why this stack
- **Go standard library** for HTTP, JSON, crypto and password hashing (PBKDF2, `crypto/pbkdf2`). The
  only third-party module is the PostgreSQL driver, `github.com/jackc/pgx/v5`.
- **PostgreSQL** in production: data survives restarts and redeploys, and the schema enforces the rules.
  For example, no video sessions, a partner must belong to a service, and a report needs consent text.
- **Server-Sent Events** for live chat and console updates: plain HTTP, built-in browser reconnect.
  Kept in process memory, so **run one instance** (see the deploy guide).
- **Audio** is browser-to-browser (WebRTC); the server only relays the signalling messages.

## Adding an endpoint
1. Put it in the feature package, or in a new `internal/<feature>/` package with `New(...)` and `Register(mux)`.
2. Wrap it with `auth.Survivor(...)` or `auth.Staff(roles...)(...)`.
3. Need new data? Add methods to `store.Store` and implement them in both `store/memory.go` and
   `store/postgres/postgres.go`. Add a migration file if the schema changes, and extend
   `store/storetest` so both stores are tested the same way.
4. Store errors: `store.ErrNotFound` → 404; anything else → `httpx.Internal(w, r, err)`, a generic 500.
   Never ignore an error.
5. Register it in `internal/app/app.go`, add an API test in `internal/app/app_test.go`, and document it
   in `docs/API.md`.

## Before real (non-demo) use
- End-to-end encrypted chat.
- Retention and deletion policies.
- Encrypting stored emails.
- Hosting in Ethiopia and ECA registration (Proclamation 1321/2024).
- A real staff account process instead of seeded demo accounts.
