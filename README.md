# Mela

Healing-first app for survivors of sexual violence (Biruh-Enat Women's Tech Innovation Hackathon 2026, Track 01).
**Synthetic data only.** Every name, number and account in this repo is made up.

## The three parts

| Folder | What it is | Stack | Who |
|---|---|---|---|
| `web/` | The survivor app, an installable **PWA** (works offline) | React 19 + TypeScript + Vite + vite-plugin-pwa | Feature owners |
| `console/` | Staff web console: counsellors, religious leaders, mock one-stop centre inbox | React + TypeScript + Vite | Console owner(s) |
| `backend/` | API + live updates, serves both apps in the demo | **Go 1.23+, standard library only** | Backend owner |

## Run it (3 terminals)

```bash
# 1. API on :8080 (demo accounts are seeded on first start)
cd backend && go run ./cmd/server

# 2. Survivor PWA on http://localhost:5173
cd web && npm install && npm run dev

# 3. Staff console on http://localhost:5174/console/
cd console && npm install && npm run dev
```

Both Vite dev servers forward `/api` to the Go server, so there is no CORS setup.

**Demo staff accounts** (password `mela-demo`): `therapist1`, `orthodox1`, `muslim1`, `protestant1`, `catholic1`, `onestop1` (partner inbox).

## Demo build: one binary, one address

```bash
cd web && npm run build && cd ../console && npm run build && cd ../backend
go build -o mela ./cmd/server
./mela -web ../web/dist -console ../console/dist      # PWA at /, console at /console/
```

A PWA only installs and works offline over **HTTPS** (localhost is the exception). Deploy the binary on any host that gives you HTTPS. For the pilot, the plan is an Ethiopian data centre (data protection law 1321/2024).

## Where things live

```
mela/
├── README.md                ← you are here
├── docs/
│   ├── API.md               ← every endpoint (the contract between web, console and backend)
│   └── CONVENTIONS.md       ← folder rules, git workflow, privacy rules
├── backend/
│   ├── cmd/server/main.go   ← wiring: routes, static files, shutdown
│   └── internal/
│       ├── platform/        ← httpx (JSON, logging), store (data), sse (live events), ids
│       ├── auth/            ← anonymous survivor tokens, staff login, role checks
│       ├── sessions/        ← talk to someone (chat + audio signalling)
│       ├── crisis/          ← "I'm not safe right now" alerts + 24 h follow-up
│       ├── reports/         ← service directory + report with consent + partner inbox
│       └── seed/            ← synthetic demo staff and services
├── web/src/
│   ├── app/                 ← router, shell (quick exit + crisis button), home, settings
│   ├── shared/              ← api client, PIN lock + encryption, storage, profile, i18n, ui, styles
│   └── features/            ← ONE FOLDER PER FEATURE, each with its own README task card
│       ├── safe-entry/      ├── healing-course/  ├── journal/     ├── crisis/
│       ├── talk/            ├── report/          ├── urgent-care/ ├── supporter-guide/
│       ├── voice/           ├── gentle-guide/    └── skills/
└── console/src/
    ├── app/                 ← router + nav
    ├── shared/              ← staff api client, types, styles
    └── features/            ← login, queue, chat, crisis-alerts, partner-inbox
```

Start with your feature's `README.md`: it says what the screen looks like, the flow, and what "done" means for the demo.
