# Deploying: API on Render, PWA on Vercel

```
Browser ── https://emye-blond.vercel.app ──▶ Vercel (static Next.js export of web/)
   │
   └── fetch + EventSource ──▶ https://<service>.onrender.com/api/*  (Go API, Render web service)
                                        │
                                        └── PostgreSQL (Render managed database, internal URL)
```

The PWA and the API are on **different origins**, so:
- The API allows exactly the origins in `MELA_ALLOWED_ORIGINS` (CORS).
- The PWA is built with `NEXT_PUBLIC_API_URL` set to the Render URL.

Nothing in this guide has been applied to any Render or Vercel account. These are the steps for
whoever is authorised to deploy.

## 1. Backend on Render

### Option A: Blueprint (`render.yaml` at the repo root)
1. In Render: **New → Blueprint**, then pick the repository. It creates:
   - `emye-db` (PostgreSQL)
   - `emye-api` (Go web service), with `DATABASE_URL` wired to the database's internal URL
2. Enter the values marked `sync: false` when asked:
   - `MELA_DEMO_PASSWORD`: at least 12 characters, generated, shared only with the staff who need it.
   - `SMTP_*`: optional. Leave `SMTP_HOST` empty to keep email off.
3. Choose plans in the dashboard. On a free database plan, check Render's current limits before
   relying on it: free databases have expired after a fixed period in the past.

### Option B: manual
1. **New → PostgreSQL.** Pick the same region as the web service: the internal URL only works within one region.
2. **New → Web Service** from the repo, with these settings (all taken from this repository):

| Setting | Value |
|---|---|
| Root directory | `backend` |
| Runtime | Go |
| Build command | `go build -o mela ./cmd/server` |
| Start command | `./mela` |
| Health check path | `/api/health` |

3. Environment variables:

| Key | Value |
|---|---|
| `MELA_ENV` | `production` |
| `DATABASE_URL` | the database's **Internal Database URL** |
| `MELA_ALLOWED_ORIGINS` | `https://emye-blond.vercel.app` (add the custom domain later, comma-separated) |
| `MELA_TRUST_PROXY` | `true` |
| `MELA_DEMO_PASSWORD` | long random value |
| `SMTP_HOST`, `SMTP_PORT`, `SMTP_USER`, `SMTP_PASS`, `SMTP_FROM` | optional |

You don't set `PORT`: Render provides it and the server listens on it.

**Go version:** `backend/go.mod` needs Go 1.25 or newer. Go 1.21+ fetches the right toolchain by
itself, but check the first build log to confirm which version ran.

### What happens at startup
1. **Settings are checked.** Production refuses to start without `DATABASE_URL`, without
   `MELA_ALLOWED_ORIGINS`, or with a missing, weak or default `MELA_DEMO_PASSWORD`.
2. **Migrations run** (logged as `database migration applied: …`).
3. **Demo staff and services are seeded,** on the first start only.
4. **The server listens** and logs the CORS allowlist.

### Check it
```bash
curl https://<service>.onrender.com/api/health        # {"database":"ok","status":"ok"}
curl -i -H "Origin: https://emye-blond.vercel.app" https://<service>.onrender.com/api/crisis/status
#   → Access-Control-Allow-Origin: https://emye-blond.vercel.app
```

## 2. Frontend on Vercel

In the Vercel project for `web/`:
1. Set the **Environment Variable** `NEXT_PUBLIC_API_URL` = `https://<service>.onrender.com`
   (no trailing slash) for Production. It is baked in at **build time**, so redeploy after changing it.
2. Build settings follow `web/package.json`:
   - Build: `npm run build`. It produces the static export in `out/`, then copies it to `dist/`.
   - Output directory: `out`.
   - Check that the existing Vercel project matches these settings; this repository doesn't set them.

**Preview deployments** have other domains (`*.vercel.app`) and are **not** in the CORS allowlist.
Add specific preview URLs to `MELA_ALLOWED_ORIGINS` if needed. Wildcards are rejected on purpose.

### Custom domain later
Add it to `MELA_ALLOWED_ORIGINS`, comma-separated:
```
https://emye-blond.vercel.app,https://app.example.org
```
Then redeploy the API. The PWA doesn't need rebuilding unless the API URL itself changes.

## 3. Moving existing data (only if you have an old `data/mela.json`)

See [database.md](database.md#importing-an-existing-json-snapshot). Run the importer from a trusted
machine with the database's **External** URL and `?sslmode=require`. Then restart the API, so missing
staff password hashes are set.

## 4. Things to know

- **Run one instance.** Live updates (SSE) and the rate limiters are kept in process memory. With two
  instances, a chat message posted on one would not reach a browser connected to the other.
  - **Scaling out:** route events through PostgreSQL `LISTEN/NOTIFY` (not built).
- **Free web services sleep when idle.** The first request after a sleep is slow, and open SSE streams
  drop. The browser's EventSource reconnects by itself.
- **Logs:** route pattern, status and duration only. No bodies, tokens, query strings or IP addresses.
- **Secrets:** only in Render's environment settings. `backend/.env.example` holds placeholders.
- **Staff console:** not deployed by this guide. It is still served same-origin only and has no API
  URL setting yet (planned for the console phase; see backend-audit-report.md).
