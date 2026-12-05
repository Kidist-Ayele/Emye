// Pure learning-progress rules. No React, no storage: safe to reuse when progress
// moves to (or is mirrored by) the Go backend.
import type {
  CourseLesson,
  CourseProgress,
  CourseProgressSummary,
  CourseTrack,
  LearningActivity,
  LearningActivityKind,
  LearningState,
  LearningStats,
  SkillCourse,
} from '@/types/course.types'

export const EMPTY_LEARNING_STATE: LearningState = { version: 1, progress: {}, activity: [] }

const MAX_ACTIVITY = 30

export function courseLessons(course: SkillCourse): CourseLesson[] {
  return course.modules.flatMap((m) => m.lessons)
}

export function courseMinutes(course: SkillCourse): number {
  return courseLessons(course).reduce((sum, l) => sum + l.durationMinutes, 0)
}

export function formatMinutes(total: number): string {
  if (total < 60) return `${total} min`
  const h = Math.floor(total / 60)
  const m = total % 60
  return m ? `${h} h ${m} min` : `${h} h`
}

export function findLesson(course: SkillCourse, lessonId: string | undefined): CourseLesson | undefined {
  if (!lessonId) return undefined
  return courseLessons(course).find((l) => l.id === lessonId)
}

/** The first lesson not yet completed, in course order. */
export function nextLesson(course: SkillCourse, progress?: CourseProgress): CourseLesson | undefined {
  const done = new Set(progress?.completedLessonIds ?? [])
  return courseLessons(course).find((l) => !done.has(l.id))
}

export function summarize(course: SkillCourse, progress?: CourseProgress): CourseProgressSummary {
  const lessons = courseLessons(course)
  const validIds = new Set(lessons.map((l) => l.id))
  const completedLessons = (progress?.completedLessonIds ?? []).filter((id) => validIds.has(id)).length
  const totalLessons = lessons.length
  const percent = totalLessons ? Math.round((completedLessons / totalLessons) * 100) : 0
  const status = !progress ? 'not_started' : completedLessons >= totalLessons && totalLessons > 0 ? 'completed' : 'in_progress'
  return {
    course,
    status,
    totalLessons,
    completedLessons,
    percent,
    totalMinutes: courseMinutes(course),
    nextLesson: nextLesson(course, progress),
    lastAccessedAt: progress?.lastAccessedAt,
  }
}

export function summarizeAll(catalogue: SkillCourse[], state: LearningState): CourseProgressSummary[] {
  return catalogue.map((c) => summarize(c, state.progress[c.id]))
}

/** Enrolled courses, most recently used first. */
export function enrolledSummaries(summaries: CourseProgressSummary[]): CourseProgressSummary[] {
  return summaries
    .filter((s) => s.status !== 'not_started')
    .sort((a, b) => (b.lastAccessedAt ?? '').localeCompare(a.lastAccessedAt ?? ''))
}

export function continueTarget(summaries: CourseProgressSummary[]): CourseProgressSummary | undefined {
  return enrolledSummaries(summaries).find((s) => s.status === 'in_progress')
}

export function computeStats(summaries: CourseProgressSummary[], state: LearningState): LearningStats {
  let lessonsCompleted = 0
  let minutesLearned = 0
  for (const s of summaries) {
    const done = new Set(state.progress[s.course.id]?.completedLessonIds ?? [])
    for (const l of courseLessons(s.course)) {
      if (done.has(l.id)) {
        lessonsCompleted += 1
        minutesLearned += l.durationMinutes
      }
    }
  }
  const completed = summaries.filter((s) => s.status === 'completed')
  return {
    inProgress: summaries.filter((s) => s.status === 'in_progress').length,
    completedCourses: completed.length,
    lessonsCompleted,
    minutesLearned,
    certificatesEarned: completed.filter((s) => s.course.certificate).length,
  }
}

/**
 * Recommendations: courses not started yet. Beginner courses and tracks the learner
 * has not tried come first; intermediate courses follow a started course in the same track.
 */
export function recommend(summaries: CourseProgressSummary[], track: CourseTrack | 'all' = 'all'): CourseProgressSummary[] {
  const startedTracks = new Set(summaries.filter((s) => s.status !== 'not_started').map((s) => s.course.track))
  const score = (s: CourseProgressSummary) => {
    let n = 0
    if (s.course.level === 'beginner') n += 2
    if (!startedTracks.has(s.course.track)) n += 1
    if (s.course.level === 'intermediate' && startedTracks.has(s.course.track)) n += 2
    return n
  }
  return summaries
    .filter((s) => s.status === 'not_started' && (track === 'all' || s.course.track === track))
    .sort((a, b) => score(b) - score(a))
}

// ---------------------------------------------------------------------------
// State transitions (immutable). Each returns a new LearningState.
// ---------------------------------------------------------------------------

function newId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? crypto.randomUUID()
    : `${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`
}

function withActivity(
  state: LearningState,
  kind: LearningActivityKind,
  courseId: string,
  at: string,
  lessonId?: string,
): LearningActivity[] {
  // Collapse repeated "opened" events for the same lesson so the feed stays useful.
  const rest =
    kind === 'opened_lesson'
      ? state.activity.filter((a) => !(a.kind === 'opened_lesson' && a.courseId === courseId && a.lessonId === lessonId))
      : state.activity
  return [{ id: newId(), kind, courseId, lessonId, at }, ...rest].slice(0, MAX_ACTIVITY)
}

export function enroll(state: LearningState, courseId: string, now = new Date().toISOString()): LearningState {
  if (state.progress[courseId]) return state
  return {
    ...state,
    progress: {
      ...state.progress,
      [courseId]: { courseId, enrolledAt: now, completedLessonIds: [], lastAccessedAt: now },
    },
    activity: withActivity(state, 'enrolled', courseId, now),
  }
}

export function openLesson(state: LearningState, courseId: string, lessonId: string, now = new Date().toISOString()): LearningState {
  const p = state.progress[courseId]
  if (!p) return state
  return {
    ...state,
    progress: { ...state.progress, [courseId]: { ...p, lastLessonId: lessonId, lastAccessedAt: now } },
    activity: withActivity(state, 'opened_lesson', courseId, now, lessonId),
  }
}

export function setLessonComplete(
  state: LearningState,
  course: SkillCourse,
  lessonId: string,
  complete: boolean,
  now = new Date().toISOString(),
): LearningState {
  const p = state.progress[course.id]
  if (!p) return state
  const ids = new Set(p.completedLessonIds)
  if (complete === ids.has(lessonId)) return state
  if (complete) ids.add(lessonId)
  else ids.delete(lessonId)

  const total = courseLessons(course).length
  const done = courseLessons(course).filter((l) => ids.has(l.id)).length
  const courseNowComplete = total > 0 && done >= total
  const next: CourseProgress = {
    ...p,
    completedLessonIds: [...ids],
    lastLessonId: lessonId,
    lastAccessedAt: now,
    completedAt: courseNowComplete ? (p.completedAt ?? now) : undefined,
  }

  let activity = state.activity
  if (complete) {
    activity = withActivity(state, 'completed_lesson', course.id, now, lessonId)
    if (courseNowComplete && !p.completedAt) {
      activity = withActivity({ ...state, activity }, 'completed_course', course.id, now)
    }
  }
  return { ...state, progress: { ...state.progress, [course.id]: next }, activity }
}

export function leaveCourse(state: LearningState, courseId: string): LearningState {
  if (!state.progress[courseId]) return state
  const { [courseId]: _removed, ...progress } = state.progress
  return { ...state, progress, activity: state.activity.filter((a) => a.courseId !== courseId) }
}

/** Defensive parse for data read from storage (or, later, from the API). */
export function normalizeLearningState(raw: unknown): LearningState {
  if (!raw || typeof raw !== 'object') return EMPTY_LEARNING_STATE
  const r = raw as Partial<LearningState>
  return {
    version: 1,
    progress: r.progress && typeof r.progress === 'object' ? r.progress : {},
    activity: Array.isArray(r.activity) ? r.activity : [],
  }
}

export function relativeTime(iso: string | undefined, now = Date.now()): string {
  if (!iso) return ''
  const diff = Math.max(0, now - new Date(iso).getTime())
  const min = Math.round(diff / 60000)
  if (min < 1) return 'Just now'
  if (min < 60) return `${min} min ago`
  const h = Math.round(min / 60)
  if (h < 24) return `${h} h ago`
  const d = Math.round(h / 24)
  if (d === 1) return 'Yesterday'
  if (d < 7) return `${d} days ago`
  return new Date(iso).toLocaleDateString()
}
