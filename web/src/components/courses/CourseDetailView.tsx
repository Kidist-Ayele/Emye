'use client'

import Link from 'next/link'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { useLearning } from '@/hooks/useLearning'
import { courseLessons, formatMinutes, summarize } from '@/lib/learning'
import { prefersReducedMotion } from '@/lib/display-preferences'
import { coursesService } from '@/services/courses.service'
import type { CourseLesson, SkillCourse } from '@/types/course.types'
import { AlertBanner, Icon, Modal, ProgressRing, Skeleton } from '@/components/ui'
import { trackLabel } from './CourseCard'
import { DELIVERY_LABEL, LEVEL_LABEL, RESOURCE_LABEL } from './courseLabels'
import './Courses.css'

function lessonFromHash(course: SkillCourse): string | undefined {
  if (typeof window === 'undefined') return undefined
  const match = window.location.hash.match(/lesson=([\w-]+)/)
  const id = match?.[1]
  return id && courseLessons(course).some((l) => l.id === id) ? id : undefined
}

export function CourseDetailView({ courseId }: { courseId: string }) {
  const course = coursesService.getCourseById(courseId)
  if (!course) {
    return (
      <main id="main-content" className="ui-page" aria-labelledby="lp-missing">
        <div className="lp-empty">
          <span className="ui-row-icon">
            <Icon name="help" size={18} />
          </span>
          <div>
            <h1 id="lp-missing" className="lp-missing-title">
              Course not found
            </h1>
            <p className="ui-muted ui-small">This course may have been removed or renamed.</p>
            <Link href={ROUTES.COURSES} className="ui-link">
              Back to all courses <Icon name="arrow-right" size={14} />
            </Link>
          </div>
        </div>
      </main>
    )
  }
  return <CourseDetail course={course} />
}

function CourseDetail({ course }: { course: SkillCourse }) {
  const learning = useLearning()
  const { state, status } = learning
  const progress = state.progress[course.id]
  const summary = useMemo(() => summarize(course, progress), [course, progress])
  const lessons = useMemo(() => courseLessons(course), [course])
  const completed = useMemo(() => new Set(progress?.completedLessonIds ?? []), [progress])

  const [activeId, setActiveId] = useState<string | undefined>(undefined)
  const [confirmLeave, setConfirmLeave] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)
  const panelHeading = useRef<HTMLHeadingElement | null>(null)

  const enrolled = Boolean(progress)
  const loading = status === 'loading'

  // Deep link: /courses/<id>#lesson=<lessonId> (used by the dashboard's Continue button).
  useEffect(() => {
    const fromHash = lessonFromHash(course)
    if (fromHash) setActiveId(fromHash)
  }, [course])

  // Record "opened lesson" once progress has loaded, for enrolled learners only.
  const { openLesson } = learning
  useEffect(() => {
    if (activeId && enrolled && status === 'ready') void openLesson(course.id, activeId)
    // openLesson is stable; re-run only when the lesson or enrolment changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [activeId, enrolled, status, course.id])

  const selectLesson = useCallback((id: string) => {
    setActiveId(id)
    setNotice(null)
    if (typeof window !== 'undefined') window.history.replaceState(null, '', `#lesson=${id}`)
    window.requestAnimationFrame(() => {
      panelHeading.current?.scrollIntoView({ behavior: prefersReducedMotion() ? 'auto' : 'smooth', block: 'start' })
      panelHeading.current?.focus({ preventScroll: true })
    })
  }, [])

  const activeIndex = activeId ? lessons.findIndex((l) => l.id === activeId) : -1
  const activeLesson = activeIndex >= 0 ? lessons[activeIndex] : undefined
  const activeModule = activeLesson ? course.modules.find((m) => m.lessons.some((l) => l.id === activeLesson.id)) : undefined

  async function handleEnroll() {
    const ok = await learning.enroll(course.id)
    if (ok) {
      const first = lessons[0]
      if (first) selectLesson(first.id) // clears any old notice, so set the new one after
      setNotice('Course added to My courses. Your progress is saved on this phone only.')
    }
  }

  async function handleToggleComplete(lesson: CourseLesson) {
    const nowComplete = !completed.has(lesson.id)
    const ok = await learning.setLessonComplete(course, lesson.id, nowComplete)
    if (!ok) return
    if (!nowComplete) {
      setNotice(`“${lesson.title}” marked as not done.`)
      return
    }
    const remaining = lessons.filter((l) => l.id !== lesson.id && !completed.has(l.id))
    if (remaining.length === 0) {
      setNotice(
        course.certificate
          ? 'You finished every lesson. Well done! Certificates are issued by the partner organisation once they are confirmed.'
          : 'You finished every lesson. Well done!',
      )
    } else {
      setNotice(`Lesson complete. ${remaining.length} to go.`)
    }
  }

  async function handleLeave() {
    setConfirmLeave(false)
    const ok = await learning.leaveCourse(course.id)
    if (ok) {
      setActiveId(undefined)
      setNotice('Course removed from My courses, and its progress was deleted from this phone.')
    }
  }

  const primaryAction = (() => {
    if (loading) return <Skeleton width={180} height={44} radius={999} />
    if (!enrolled) {
      return (
        <button type="button" className="ui-pill-btn" onClick={handleEnroll} disabled={status === 'error'}>
          Start this course <Icon name="arrow-right" size={15} />
        </button>
      )
    }
    if (summary.status === 'completed') {
      return (
        <button type="button" className="ui-pill-btn ui-pill-btn--outline" onClick={() => selectLesson(lessons[0].id)}>
          Review from the start
        </button>
      )
    }
    const next = summary.nextLesson ?? lessons[0]
    return (
      <button type="button" className="ui-pill-btn" onClick={() => selectLesson(next.id)}>
        {summary.completedLessons ? 'Continue learning' : 'Begin first lesson'} <Icon name="arrow-right" size={15} />
      </button>
    )
  })()

  return (
    <main id="main-content" className="ui-page lp-course" aria-labelledby="lp-course-title">
      <nav aria-label="Breadcrumb" className="lp-crumbs">
        <Link href={ROUTES.COURSES} className="ui-link">
          <Icon name="arrow-back" size={15} /> Build your future
        </Link>
      </nav>

      <section className="lp-cover">
        <img src={course.image} alt={course.imageAlt} className="lp-cover-img" />
        <div className="lp-cover-body">
          <div className="lp-tags">
            <span className="ui-tag ui-tag--forest">{trackLabel(course.track)}</span>
            <span className="ui-tag">{LEVEL_LABEL[course.level]}</span>
            {course.offlineReady && (
              <span className="ui-tag">
                <Icon name="offline-pin" size={13} /> Works offline
              </span>
            )}
          </div>
          <h1 id="lp-course-title" tabIndex={-1}>
            {course.title}
          </h1>
          <p className="ui-lede">{course.description}</p>
          <div className="ui-meta-row">
            <span>
              <Icon name="layers" size={15} /> {course.modules.length} modules · {lessons.length} lessons
            </span>
            <span>
              <Icon name="clock" size={15} /> {formatMinutes(summary.totalMinutes)} total
            </span>
            {course.certificate && (
              <span>
                <Icon name="award" size={15} /> Certificate
              </span>
            )}
          </div>
          <div className="lp-cover-actions">{primaryAction}</div>
        </div>
      </section>

      {status === 'error' && (
        <AlertBanner tone="warning" title="Your saved progress couldn't be opened" role="alert">
          <p>You can still read the lessons. Starting the course and tracking progress need the app to be unlocked.</p>
          <button type="button" className="ui-pill-btn ui-pill-btn--quiet lp-retry" onClick={() => void learning.retry()}>
            <Icon name="refresh" size={15} /> Try again
          </button>
        </AlertBanner>
      )}
      {learning.saveError && (
        <AlertBanner tone="danger" title="Not saved">
          {learning.saveError}
        </AlertBanner>
      )}
      <div role="status" aria-live="polite" className={notice ? 'lp-notice' : 'visually-hidden'}>
        {notice && (
          <>
            <Icon name="check" size={16} />
            <span>{notice}</span>
          </>
        )}
      </div>

      <div className="lp-detail">
        <div className="lp-detail-main">
          {activeLesson && (
            <section className="ui-panel lp-lesson" aria-labelledby="lp-lesson-title">
              <p className="lp-lesson-crumb">
                {activeModule?.title} · Lesson {activeIndex + 1} of {lessons.length}
              </p>
              <h2 id="lp-lesson-title" ref={panelHeading} tabIndex={-1}>
                {activeLesson.title}
              </h2>
              <div className="ui-meta-row">
                <span>
                  <Icon name="clock" size={14} /> {activeLesson.durationMinutes} min
                </span>
                {completed.has(activeLesson.id) && (
                  <span className="lp-done-text">
                    <Icon name="check" size={14} /> Completed
                  </span>
                )}
              </div>
              <p className="lp-lesson-summary">{activeLesson.summary}</p>

              {activeLesson.keyPoints.length > 0 && (
                <div className="lp-keypoints">
                  <h3>Key points</h3>
                  <ul>
                    {activeLesson.keyPoints.map((p) => (
                      <li key={p}>{p}</li>
                    ))}
                  </ul>
                </div>
              )}

              {activeLesson.resources.length > 0 && (
                <div className="lp-resources">
                  <h3>Learning resources</h3>
                  <ul role="list">
                    {activeLesson.resources.map((r) => (
                      <li key={r.id} className="lp-resource">
                        <span className="ui-row-icon">
                          <Icon name={r.kind === 'audio' ? 'volume' : r.kind === 'practice' ? 'heart' : 'file'} size={16} />
                        </span>
                        <span>
                          <span className="lp-resource-title">{r.title}</span>
                          <span className="lp-resource-desc">
                            {RESOURCE_LABEL[r.kind]} · {r.description}
                          </span>
                        </span>
                      </li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="lp-lesson-actions">
                {enrolled ? (
                  <button
                    type="button"
                    className={`ui-pill-btn ${completed.has(activeLesson.id) ? 'ui-pill-btn--outline' : ''}`}
                    onClick={() => handleToggleComplete(activeLesson)}
                    aria-pressed={completed.has(activeLesson.id)}
                  >
                    <Icon name="check" size={15} />
                    {completed.has(activeLesson.id) ? 'Completed · undo' : 'Mark as complete'}
                  </button>
                ) : (
                  <button type="button" className="ui-pill-btn" onClick={handleEnroll} disabled={loading || status === 'error'}>
                    Start course to track progress
                  </button>
                )}
                <div className="lp-lesson-nav">
                  <button
                    type="button"
                    className="ui-pill-btn ui-pill-btn--quiet"
                    disabled={activeIndex <= 0}
                    onClick={() => selectLesson(lessons[activeIndex - 1].id)}
                  >
                    <Icon name="arrow-back" size={15} /> Previous
                  </button>
                  <button
                    type="button"
                    className="ui-pill-btn ui-pill-btn--quiet"
                    disabled={activeIndex >= lessons.length - 1}
                    onClick={() => selectLesson(lessons[activeIndex + 1].id)}
                  >
                    Next <Icon name="arrow-right" size={15} />
                  </button>
                </div>
              </div>
            </section>
          )}

          <section className="ui-section" aria-labelledby="lp-objectives-title">
            <h2 id="lp-objectives-title">What you&apos;ll learn</h2>
            <ul className="lp-objectives" role="list">
              {course.objectives.map((o) => (
                <li key={o}>
                  <Icon name="check" size={16} />
                  <span>{o}</span>
                </li>
              ))}
            </ul>
          </section>

          <section className="ui-section" aria-labelledby="lp-content-title">
            <div className="ui-section-head">
              <div>
                <h2 id="lp-content-title">Course content</h2>
                <p>Open any lesson to read about it. Lessons are not locked, so go in any order.</p>
              </div>
            </div>
            <ol className="lp-modules" role="list">
              {course.modules.map((m, mi) => {
                const doneInModule = m.lessons.filter((l) => completed.has(l.id)).length
                return (
                  <li key={m.id} className="lp-module">
                    <div className="lp-module-head">
                      <span className="lp-module-num" aria-hidden="true">
                        {mi + 1}
                      </span>
                      <div>
                        <h3>{m.title}</h3>
                        <p className="ui-muted ui-small">{m.summary}</p>
                      </div>
                      <span className="lp-module-count">
                        {doneInModule}/{m.lessons.length}
                        <span className="visually-hidden"> lessons completed</span>
                      </span>
                    </div>
                    <ul className="lp-lessons" role="list">
                      {m.lessons.map((l) => {
                        const isDone = completed.has(l.id)
                        const isNext = enrolled && summary.nextLesson?.id === l.id
                        const isActive = activeId === l.id
                        return (
                          <li key={l.id}>
                            <button
                              type="button"
                              className={`lp-lesson-row ${isActive ? 'is-active' : ''}`}
                              aria-current={isActive ? 'step' : undefined}
                              onClick={() => selectLesson(l.id)}
                            >
                              <span className={`lp-lesson-status ${isDone ? 'is-done' : isNext ? 'is-next' : ''}`} aria-hidden="true">
                                {isDone ? <Icon name="check" size={14} /> : null}
                              </span>
                              <span className="lp-lesson-row-text">
                                <span className="lp-lesson-row-title">{l.title}</span>
                                <span className="lp-lesson-row-sub">{l.summary}</span>
                              </span>
                              <span className="lp-lesson-row-meta">
                                {isDone ? 'Done' : isNext ? 'Up next' : `${l.durationMinutes} min`}
                              </span>
                            </button>
                          </li>
                        )
                      })}
                    </ul>
                  </li>
                )
              })}
            </ol>
          </section>
        </div>

        <aside className="lp-detail-side" aria-label="Your progress and course facts">
          <div className="ui-panel lp-progress-card">
            <h2 className="lp-side-title">Your progress</h2>
            {loading ? (
              <Skeleton height={72} />
            ) : enrolled ? (
              <>
                <div className="lp-progress-head">
                  <ProgressRing value={summary.percent} label={`${course.title} progress`} />
                  <div>
                    <p className="lp-progress-big">
                      {summary.completedLessons} of {summary.totalLessons} lessons
                    </p>
                    <p className="ui-muted ui-small">
                      {summary.status === 'completed'
                        ? 'Course complete'
                        : `About ${formatMinutes(
                            lessons.filter((l) => !completed.has(l.id)).reduce((n, l) => n + l.durationMinutes, 0),
                          )} left`}
                    </p>
                  </div>
                </div>
                <button type="button" className="lp-text-btn" onClick={() => setConfirmLeave(true)}>
                  <Icon name="trash" size={14} /> Remove from my courses
                </button>
              </>
            ) : (
              <p className="ui-muted ui-small">
                You haven&apos;t started this course. Starting saves it to <strong>My courses</strong> on this phone, and
                no one is contacted.
              </p>
            )}
          </div>

          <div className="ui-panel ui-panel--plain lp-facts">
            <h2 className="lp-side-title">About this course</h2>
            <dl>
              <div>
                <dt>How it&apos;s taught</dt>
                <dd>{DELIVERY_LABEL[course.delivery]}</dd>
              </div>
              <div>
                <dt>Level</dt>
                <dd>{LEVEL_LABEL[course.level]}</dd>
              </div>
              <div>
                <dt>Partner</dt>
                <dd>{course.partner}</dd>
              </div>
              <div>
                <dt>Certificate</dt>
                <dd>{course.certificate ? 'Yes, from the partner organisation' : 'No'}</dd>
              </div>
            </dl>
            {course.delivery !== 'online' && (
              <p className="lp-facts-note">
                In-person sessions will be arranged with a partner organisation. That step is not available in the app yet,
                and starting the course here does not share anything with anyone.
              </p>
            )}
          </div>
        </aside>
      </div>

      <Modal open={confirmLeave} title="Remove this course?" onClose={() => setConfirmLeave(false)}>
        <p className="ui-muted" style={{ marginBottom: 16 }}>
          “{course.title}” and its progress will be deleted from this phone. You can start it again at any time.
        </p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="ui-pill-btn ui-pill-btn--quiet" onClick={() => setConfirmLeave(false)}>
            Keep course
          </button>
          <button type="button" className="ui-pill-btn lp-danger-btn" onClick={handleLeave}>
            Remove
          </button>
        </div>
      </Modal>
    </main>
  )
}
