# Session chat (console side)

**Owner:** _(name)_  ·  **Branch:** `feat/chat`  ·  **Folder:** `console/src/features/chat/` (only edit inside it)

**Goal:** The counsellor talks with her in real time.

## What it looks like
- Header: her nickname, mode, priority
- Messages + send box
- End session

## Flow
1. Load GET /api/staff/sessions/{id}/messages
2. Listen on /api/staff/sessions/{id}/events
3. Send POST /api/staff/sessions/{id}/messages
4. End POST /api/staff/sessions/{id}/close

## Done for the demo (5 Dec)
- [ ] Works end to end with the PWA talk feature

## Stretch (only if done early)
- Audio call (WebRTC, same signalling as the PWA)

## Uses
- `@shared/api`
