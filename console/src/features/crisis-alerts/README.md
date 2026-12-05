# Crisis follow-ups

**Owner:** _(name)_  ·  **Branch:** `feat/crisis-alerts`  ·  **Folder:** `console/src/features/crisis-alerts/` (only edit inside it)

**Goal:** Every crisis tap gets a human follow-up within 24 hours.

## What it looks like
- Table: raised at, follow-up due (countdown), linked session, marked safe?, followed up?
- “Mark as followed up” button

## Flow
1. GET /api/staff/crisis (open ones first)
2. POST /api/staff/crisis/{id}/followed-up

## Done for the demo (5 Dec)
- [ ] Overdue rows highlighted

## Stretch (only if done early)
- Live refresh on `crisis.alert`

## Uses
- `@shared/api`
