# Requests queue

**Owner:** _(name)_  ·  **Branch:** `feat/queue`  ·  **Folder:** `console/src/features/queue/` (only edit inside it)

**Goal:** Counsellors see waiting requests (crisis first) and accept one.

## What it looks like
- Online/offline switch (POST /api/staff/presence)
- List: nickname, therapist/religious, path, chat/audio, waiting time; crisis rows in red at the top
- Accept button

## Flow
1. Go online → list loads (GET /api/staff/sessions?status=waiting)
2. Live updates from /api/staff/events (`session.requested`, `session.updated`, `crisis.alert`)
3. Accept → POST /api/staff/sessions/{id}/accept → /session/{id}

## Done for the demo (5 Dec)
- [ ] Live list without refresh
- [ ] Crisis requests on top
- [ ] Two counsellors cannot accept the same request (server returns 409)

## Stretch (only if done early)
- Sound on a new crisis request

## Uses
- `@shared/api` request, events
