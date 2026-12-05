# Mela API (v0, demo)

Base path `/api`. JSON in and out. Errors: `{"error": "message"}` with a 4xx/5xx status.
Auth: `Authorization: Bearer <token>`. Live-event routes (`…/events`) take `?token=` instead, because the browser's EventSource cannot send headers.
Live events use **Server-Sent Events**: `event: <type>` + `data: <json>`.

## Survivor (PWA)

| Method | Path | Body → Response |
|---|---|---|
| POST | `/api/auth/anonymous` | – → `{token}` (201). No name, phone or email, ever. |
| GET | `/api/services` | public → `Service[]` (synthetic directory) |
| GET | `/api/crisis/status` | public → `{counsellorOnline}` |
| POST | `/api/crisis` | – → `{alert, counsellorOnline, session \| null}`. Always records a 24 h follow-up; opens a crisis chat when a therapist is online |
| POST | `/api/crisis/{id}/safe` | – → `{ok}` |
| POST | `/api/sessions` | `{counsellorType: therapist\|religious, faithPath, mode: chat\|audio}` → `Session` (201). Religious needs a non-neutral path. **No video.** |
| GET | `/api/sessions/mine` | → `Session[]` |
| GET | `/api/sessions/{id}` | → `Session` |
| GET | `/api/sessions/{id}/messages` | → `Message[]` |
| POST | `/api/sessions/{id}/messages` | `{kind?: text\|signal, body}` → `Message`. `signal` (WebRTC audio) is relayed live, never stored |
| POST | `/api/sessions/{id}/close` | → `Session` |
| GET | `/api/sessions/{id}/events` | SSE: `session.updated`, `message` |
| POST | `/api/reports` | `{serviceId, shared: {k: v}, contactPreference: none\|in_app\|phone_call, consent: {given: true, text}}` → `Report` (201). Rejected without consent and its exact text |
| GET | `/api/reports/mine` | → `Report[]` |
| POST | `/api/reports/{id}/withdraw` | → `Report` (her details are removed) |

## Staff console

| Method | Path | Who | Body → Response |
|---|---|---|---|
| POST | `/api/staff/login` | all | `{username, password}` → `{token, staff}` |
| GET | `/api/staff/me` | all | → `Staff` |
| POST | `/api/staff/presence` | therapist, religious | `{online}` → `{online}` |
| GET | `/api/staff/sessions?status=waiting` | therapist, religious | → `Session[]` (crisis first; religious leaders see their own path only) |
| POST | `/api/staff/sessions/{id}/accept` | therapist, religious | → `Session` (409 if already taken) |
| GET/POST | `/api/staff/sessions/{id}/messages` | assigned counsellor | as survivor side |
| POST | `/api/staff/sessions/{id}/close` | assigned counsellor | → `Session` |
| GET | `/api/staff/sessions/{id}/events` | assigned counsellor | SSE: `session.updated`, `message` |
| GET | `/api/staff/events` | therapist, religious | SSE: `session.requested`, `session.updated`, `crisis.alert` |
| GET | `/api/staff/crisis` | therapist, religious | → `CrisisAlert[]` (open first) |
| POST | `/api/staff/crisis/{id}/followed-up` | therapist, religious | → `CrisisAlert` |
| GET | `/api/partner/reports` | partner | → `Report[]` for its own service only |
| POST | `/api/partner/reports/{id}/status` | partner | `{status: received\|in_progress\|closed}` → `Report` |
| GET | `/api/partner/events` | partner | SSE: `report.received`, `report.updated` |

Types: `backend/internal/platform/store/store.go` (Go) and `web/src/shared/api/types.ts` (TypeScript). Keep them in step.

## Not in the API on purpose
- **Journal**: stays on her phone only.
- **Lessons, supporter guide, skills catalogue, urgent-care card, emergency contacts**: bundled in the PWA so they work offline.
