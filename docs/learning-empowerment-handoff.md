# Learning & empowerment frontend: backend handoff

Status: frontend only (branch `feature/learning-empowerment-frontend`). **No Go code, endpoints or schemas exist for anything below.** This file lists what the Go phase would need if the team decides to move any of this data to the server.

**Decision (5 Dec 2026): keep it bundled.** The backend phase (`feature/backend-audit-and-api-completion`) did not build any of the candidate endpoints below. Courses, lessons and the supporter guide stay in the PWA, and progress stays encrypted on the phone. Revisit only if the team decides on opt-in sync.

## Where the data lives today

| Data | Source today | File |
|---|---|---|
| Skills catalogue (6 courses, 4 tracks, modules, lessons, resources) | Bundled, synthetic | `web/src/data/courses.catalogue.ts` |
| Course progress, recent activity | Phone only, encrypted with the PIN (`secure:learning:progress`) | `web/src/services/learning.service.ts` |
| Supporter guide content (4 modules, FAQ, workflow) | Bundled, **draft pending psychologist review** | `web/src/data/supporter-guide.ts` |
| Supporter reading progress | Phone only, encrypted (`secure:supporter:progress`) | `web/src/services/supporter.service.ts` |
| Display & accessibility preferences, reminders, language, voice | Phone only, in the encrypted profile (`UserProfile.display`) | `web/src/types/user.types.ts` |

`docs/API.md` says lessons, the supporter guide and the skills catalogue are bundled on purpose (offline, privacy). Keep it that way unless the team decides otherwise. Every item below is **optional**.

## Seams for a Go-backed version

- UI components never touch storage. They use `useLearning()` → `learningRepository` (interface `LearningRepository` with `load/save/clear`). To use the API, add an `apiLearningRepository` that calls `api()` from `web/src/services/api.ts` and switch the export in `learning.service.ts`.
- Progress rules (completion, stats, recommendations) are pure functions in `web/src/lib/learning.ts`, so the server can reuse the same rules.
- Types to mirror in Go `store.go`: `SkillCourse`, `CourseModule`, `CourseLesson`, `LessonResource`, `CourseProgress`, `LearningActivity`, `LearningState` (`web/src/types/course.types.ts`) and `SupporterModule`, `SupporterProgress` (`web/src/types/supporter.types.ts`).

## Candidate endpoints (not implemented)

| Method | Path | Body → Response | Notes |
|---|---|---|---|
| GET | `/api/courses` | public → `{tracks: CourseTrackInfo[], courses: SkillCourse[]}` | Refreshes the catalogue when online; the bundled copy stays the offline fallback |
| GET | `/api/courses/{id}` | public → `SkillCourse` | 404 if unknown |
| GET | `/api/learning/progress` | → `LearningState` | Only if she turns on sync (opt-in) |
| PUT | `/api/learning/progress/{courseId}` | `CourseProgress` → `CourseProgress` | Idempotent; server keeps the latest `lastAccessedAt` |
| DELETE | `/api/learning/progress/{courseId}` | → `{ok}` | "Remove from my courses" |
| DELETE | `/api/learning/progress` | → `{ok}` | Settings → Clear course progress |
| POST | `/api/courses/{id}/interest` | `{contactPreference: none\|in_app}` → `{interestId, status}` | In-person/blended enrolment with a partner. Needs a consent screen like reports |
| GET | `/api/partner/course-interest` | partner → `Interest[]` | Partner console, own courses only |
| GET | `/api/certificates/mine` | → `Certificate[]` | Only once partners issue certificates |

Not needed: settings endpoints. Display and accessibility preferences are per device and stay on the phone.

### Example shapes

```jsonc
// PUT /api/learning/progress/personal-budgeting
{ "courseId": "personal-budgeting", "enrolledAt": "2026-12-05T10:00:00Z",
  "completedLessonIds": ["pb-l1", "pb-l2"], "lastLessonId": "pb-l2",
  "lastAccessedAt": "2026-12-05T10:20:00Z" }

// POST /api/courses/creative-care-work/interest
{ "contactPreference": "in_app", "consent": { "given": true, "text": "<exact consent text shown>" } }
```

## Auth and privacy requirements

- Survivor endpoints use the existing anonymous bearer token (`POST /api/auth/anonymous`). The only identity data is the nickname and optional notification email from `POST /api/profile`. Learning endpoints must not add more (no real name, no phone), and must never return the email to staff or partners.
- Progress sync must be **opt-in**: it links course interest to the anonymous token. Default stays phone-only.
- Course interest to a partner follows the same rule as reports: an explicit consent screen listing exactly what is sent, and a way to withdraw.
- Partner role sees only interests for its own courses. Same pattern as `/api/partner/reports`.
- Do not log bodies or tokens (CONVENTIONS.md §4).
- The supporter guide needs no endpoints. It must never send anything about a survivor.

## Likely entities (if synced)

`courses`, `course_modules`, `course_lessons`, `lesson_resources`, `tracks`; `learner_progress (token_id, course_id, completed_lesson_ids, last_lesson_id, enrolled_at, last_accessed_at, completed_at)`; `course_interest (id, token_id, course_id, partner_id, contact_preference, consent_text, status, created_at, withdrawn_at)`; `certificates (id, token_id, course_id, partner_id, issued_at)`.

## Frontend features still waiting on backend or content

- In-person/blended enrolment with a partner (UI says it isn't available yet).
- Certificates (shown as "Certificates ready" from local completion only. Nothing is issued).
- Lesson media (audio files, worksheets): listed as resources, but no files exist yet.
- Gentle reminders: the preference is saved, but no reminder is sent (Gentle guide feature not built).
- Supporter guide and course content: synthetic draft, needs expert review and Amharic text.
