# Mela API (v0, demo)

Base path `/api`. JSON in and out.
- **Auth:** `Authorization: Bearer <token>`. Live-event routes (`…/events`) take `?token=` instead,
  because the browser's EventSource cannot send headers.
- **Live events:** **Server-Sent Events**, `event: <type>` + `data: <json>`.
- **Base URL:**
  - Same origin when the Go server serves the PWA, or through the `next dev` proxy.
  - In production the PWA (Vercel) calls the API (Render) at `NEXT_PUBLIC_API_URL`; see
    [deploy-render.md](deploy-render.md).

## Errors

`{"error": "message"}` with a 4xx/5xx status. Messages are safe to show and never include internal
details.

| Status | When |
|---|---|
| 400 | Validation failed, or `invalid JSON body` (malformed JSON, an unknown field, a wrong type, or trailing data) |
| 401 | Missing, unknown or expired token, or a token of the wrong kind (survivor vs staff) |
| 403 | Staff role not allowed for this route, or CORS preflight from an origin that is not allowed |
| 404 | Not found, or not yours (other people's records answer 404, not 403) |
| 409 | Session already taken |
| 413 | Body over 64 KB, or a chat message over 16 KB |
| 429 | Too many sign-in or account-creation attempts; see `Retry-After` (seconds) |
| 500 | `internal error`. Details go to the server log only |
| 503 | `/api/health` when the database is unreachable |

## Platform

| Method | Path | Response |
|---|---|---|
| GET | `/api/health` | `{status: "ok", database: "ok"}`, or 503 `{status: "unavailable", database: "unreachable"}` |

**CORS:**
- Allowed origins come from `MELA_ALLOWED_ORIGINS`, exact matches only.
- Allowed methods: `GET`, `POST`. Allowed headers: `Authorization`, `Content-Type`.
- No cookies or credentials. Preflights are cached for 10 minutes.

## Survivor (PWA)

| Method | Path | Body → Response |
|---|---|---|
| POST | `/api/auth/anonymous` | – → `{token}` (201). No name or phone, ever. Limited to 30 per client address per 10 min. The token never expires (it is her only identity) |
| GET | `/api/profile` | → `{nickname, email, emailNotifications}` (empty strings until saved) |
| POST | `/api/profile` | `{nickname: 2–32 chars, email, emailNotifications}` → same shape. Email is lower-cased and validated |
| GET | `/api/services` | public → `Service[]` (synthetic directory, by name) |
| GET | `/api/crisis/status` | public → `{counsellorOnline}` |
| POST | `/api/crisis` | – → `{alert, counsellorOnline, session \| null}` (201). Always records a 24 h follow-up; opens a crisis chat when a therapist is online |
| POST | `/api/crisis/{id}/safe` | – → `{ok}` |
| POST | `/api/sessions` | `{counsellorType: therapist\|religious, faithPath, mode: chat\|audio, nickname?}` → `Session` (201). Religious needs a non-neutral path. **No video.** Alias = `nickname`, else her profile nickname, else a random one |
| GET | `/api/sessions/mine` | → `Session[]` (newest first) |
| GET | `/api/sessions/{id}` | → `Session` |
| GET | `/api/sessions/{id}/messages` | → `Message[]` (send order) |
| POST | `/api/sessions/{id}/messages` | `{kind?: text\|signal, body ≤ 16 KB}` → `Message` (201). `signal` (WebRTC audio) is relayed live, never stored |
| POST | `/api/sessions/{id}/close` | → `Session` |
| GET | `/api/sessions/{id}/events` | SSE: `session.updated`, `message` |
| POST | `/api/reports` | `{serviceId, shared: {k: v}, contactPreference: none\|in_app\|phone_call, consent: {given: true, text}}` → `Report` (201). Rejected without consent and its exact text |
| GET | `/api/reports/mine` | → `Report[]` (newest first) |
| POST | `/api/reports/{id}/withdraw` | → `Report` (her details are removed) |

## Staff console

| Method | Path | Who | Body → Response |
|---|---|---|---|
| POST | `/api/staff/login` | all | `{username, password}` → `{token, staff, expiresAt}`. Token lasts `MELA_STAFF_TOKEN_TTL` (12 h). After 10 failures for one username, or 20 from one address, within 15 min: 429 |
| POST | `/api/staff/logout` | all | → `{ok}`. The token stops working immediately |
| GET | `/api/staff/me` | all | → `Staff` |
| POST | `/api/staff/presence` | therapist, religious | `{online}` → `{online}` |
| GET | `/api/staff/sessions?status=waiting\|active\|closed` | therapist, religious | → `Session[]` (crisis first, then oldest first; religious leaders see their own path only; crisis requests go to therapists). An unknown status gives 400 |
| POST | `/api/staff/sessions/{id}/accept` | therapist, religious | → `Session` (409 if already taken or not visible to you) |
| GET/POST | `/api/staff/sessions/{id}/messages` | assigned counsellor | as survivor side |
| POST | `/api/staff/sessions/{id}/close` | assigned counsellor | → `Session` |
| GET | `/api/staff/sessions/{id}/events` | assigned counsellor | SSE: `session.updated`, `message` |
| GET | `/api/staff/events` | therapist, religious | SSE: `session.requested`, `session.updated`, `crisis.alert` |
| GET | `/api/staff/crisis` | therapist, religious | → `CrisisAlert[]` (open first, soonest due first) |
| POST | `/api/staff/crisis/{id}/followed-up` | therapist, religious | → `CrisisAlert` |
| POST | `/api/staff/notify` | therapist, religious | `{subject (one line, ≤ 200 chars), body}` → `{sent, subscribers, smtpReady}`. Emails survivors who opted in; does nothing when SMTP is not configured |
| GET | `/api/partner/reports` | partner | → `Report[]` for its own service only |
| POST | `/api/partner/reports/{id}/status` | partner | `{status: received\|in_progress\|closed}` → `Report`. Also publishes `report.updated` |
| GET | `/api/partner/events` | partner | SSE: `report.received`, `report.updated` |

## Types

- Go: `backend/internal/platform/store/store.go`
- TypeScript: `web/src/types/` (PWA) and `console/src/shared/types.ts` (console)

Keep them in step. Survivor ids and password hashes never appear in responses.

## Not in the API on purpose
- **Journal**: stays on her phone only.
- **Lessons, supporter guide, skills catalogue, course progress, urgent-care card, emergency contacts**:
  bundled in the PWA so they work offline (decision confirmed 5 Dec: no learning sync endpoints for now).
