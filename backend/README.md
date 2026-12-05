# Mela backend (Go, standard library only)

```bash
go run ./cmd/server                  # :8080, data saved to data/mela.json
go run ./cmd/server -data ""         # memory only (fresh demo every start)
go vet ./... && go build ./...       # before every PR
```

Flags / env: `-addr` (`MELA_ADDR`), `-data` (`MELA_DATA`), `-web` (`MELA_WEB_DIR`), `-console` (`MELA_CONSOLE_DIR`), `MELA_DEMO_PASSWORD`.

## Why this stack
- **Go standard library only**: `net/http` routing (`"POST /api/sessions/{id}/messages"` patterns), JSON, crypto. Nothing to install, one binary to deploy.
- **Server-Sent Events** for live chat and console updates: plain HTTP, built-in browser reconnect, no WebSocket library.
- **In-memory store + JSON snapshot** (`internal/platform/store`): right for a 2-day demo with synthetic data. Every handler goes through `store.Read` / `store.Update`, so moving to SQLite or Postgres later only rewrites that package.
- **Audio** is browser-to-browser (WebRTC); the server only relays the signalling messages.

## Adding an endpoint
1. Put it in the feature package (`sessions`, `crisis`, `reports`) or a new `internal/<feature>/` package with `New(...)` and `Register(mux)`.
2. Wrap with `auth.Survivor(...)` or `auth.Staff(roles...)(...)`.
3. Register it in `cmd/server/main.go`, add it to `docs/API.md` and `web/src/shared/api/types.ts`.

## Before any real use (not for the hackathon)
Hash staff passwords (bcrypt), a real database with encryption at rest, end-to-end encrypted chat, rate limiting, retention and deletion policies, hosting in Ethiopia, ECA registration (Proclamation 1321/2024).
