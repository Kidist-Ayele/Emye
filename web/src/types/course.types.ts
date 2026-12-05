export type CourseTrack = 'safety' | 'money' | 'digital' | 'creative'

export type CourseLevel = 'beginner' | 'intermediate'

/** How a course is taught. `in_person` and `blended` need a partner organisation. */
export type CourseDelivery = 'online' | 'in_person' | 'blended'

export type LessonResourceKind = 'audio' | 'worksheet' | 'guide' | 'practice'

export type LessonResource = {
  id: string
  kind: LessonResourceKind
  title: string
  description: string
}

export type CourseLesson = {
  id: string
  title: string
  summary: string
  durationMinutes: number
  /** Short bullet points shown in the lesson panel. */
  keyPoints: string[]
  resources: LessonResource[]
}

export type CourseModule = {
  id: string
  title: string
  summary: string
  lessons: CourseLesson[]
}

export type SkillCourse = {
  id: string
  track: CourseTrack
  title: string
  summary: string
  description: string
  level: CourseLevel
  delivery: CourseDelivery
  /** Partner organisation. Synthetic catalogue: "To confirm" until a partner signs. */
  partner: string
  certificate: boolean
  offlineReady: boolean
  image: string
  imageAlt: string
  objectives: string[]
  modules: CourseModule[]
}

export type CourseTrackInfo = {
  id: CourseTrack
  label: string
  description: string
}

// ---------------------------------------------------------------------------
// Learner progress. Lives on the phone only (encrypted with the PIN).
// Shapes are kept JSON-friendly so a future Go API can accept them unchanged.
// ---------------------------------------------------------------------------

export type CourseProgress = {
  courseId: string
  enrolledAt: string
  completedLessonIds: string[]
  lastLessonId?: string
  lastAccessedAt: string
  completedAt?: string
}

export type LearningActivityKind = 'enrolled' | 'opened_lesson' | 'completed_lesson' | 'completed_course'

export type LearningActivity = {
  id: string
  kind: LearningActivityKind
  courseId: string
  lessonId?: string
  at: string
}

export type LearningState = {
  version: 1
  progress: Record<string, CourseProgress>
  activity: LearningActivity[]
}

export type CourseStatus = 'not_started' | 'in_progress' | 'completed'

/** Derived view of one course for a learner; computed in `lib/learning.ts`, never stored. */
export type CourseProgressSummary = {
  course: SkillCourse
  status: CourseStatus
  totalLessons: number
  completedLessons: number
  percent: number
  totalMinutes: number
  nextLesson?: CourseLesson
  lastAccessedAt?: string
}

export type LearningStats = {
  inProgress: number
  completedCourses: number
  lessonsCompleted: number
  minutesLearned: number
  certificatesEarned: number
}
