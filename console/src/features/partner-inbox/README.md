# Partner inbox (mock one-stop centre)

**Owner:** _(name)_  ·  **Branch:** `feat/partner-inbox`  ·  **Folder:** `console/src/features/partner-inbox/` (only edit inside it)

**Goal:** The service she picked receives her report and updates its status.

## What it looks like
- List of reports: received at, status, contact preference
- Detail: shared fields, the exact consent text and time
- Status buttons: received → in progress → closed

## Flow
1. GET /api/partner/reports
2. Live updates from /api/partner/events (`report.received`, `report.updated`)
3. POST /api/partner/reports/{id}/status

## Done for the demo (5 Dec)
- [ ] New report appears live during the demo
- [ ] Withdrawn reports show as withdrawn with no details

## Stretch (only if done early)
- Nothing

## Uses
- `@shared/api`
