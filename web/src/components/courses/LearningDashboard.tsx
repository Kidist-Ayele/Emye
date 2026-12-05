'use client'

import Link from 'next/link'
import { useMemo, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { useLearning } from '@/hooks/useLearning'
import {
  computeStats,
  continueTarget,
  enrolledSummaries,
  findLesson,
  formatMinutes,
  recommend,
  relativeTime,
  summarizeAll,
} from '@/lib/learning'
import { coursesService } from '@/services/courses.service'
import type { CourseTrack, LearningActivity, SkillCourse } from '@/types/course.types'
import { AlertBanner, Icon, Skeleton, StatCard } from '@/components/ui'
import { CourseCard } from './CourseCard'
import './Courses.css'

type TrackFilter = CourseTrack | 'all'

const ACTIVITY_TEXT: Record<LearningActivity['kind'], string> = {
  enrolled: 'Started course',
  opened_lesson: 'Opened lesson',
  completed_lesson: 'Completed lesson',
  completed_course: 'Finished course',
}

export function LearningDashboard() {
  const { state, status, retry } = useLearning()
  const [filter, setFilter] = useState<TrackFilter>('all')
  const catalogue = coursesService.getCourses()
  const tracks = coursesService.getTracks()

  const summaries = useMemo(() => summarizeAll(catalogue, state), [catalogue, state])
  const stats = useMemo(() => computeStats(summaries, state), [summaries, state])
  const enrolled = useMemo(() => enrolledSummaries(summaries), [summaries])
  const current = useMemo(() => continueTarget(summaries), [summaries])
  const recommended = useMemo(() => recommend(summaries, filter), [summaries, filter])
  const firstPick = useMemo(() => recommend(summaries)[0], [summaries])

  const courseById = useMemo(() => new Map<string, SkillCourse>(catalogue.map((c) => [c.id, c])), [catalogue])
  const recent = state.activity.filter((a) => courseById.has(a.courseId)).slice(0, 5)

  const loading = status === 'loading'

  return (
    <main id="main-content" className="ui-page lp-dash" aria-labelledby="lp-dash-title">
      <section className="lp-hero">
        <div className="lp-hero-text">
          <p className="ui-eyebrow">Learning &amp; empowerment</p>
          <h1 id="lp-dash-title" tabIndex={-1}>
            Build your future
          </h1>
          <p className="ui-lede">
            Practical skills at your own pace. Your courses and progress are saved privately on this phone, locked with your
            PIN.
          </p>
        </div>

        {loading ? (
          <div className="lp-continue" aria-hidden="true">
            <Skeleton width={104} height={104} radius={12} />
            <div className="lp-continue-body">
              <Skeleton width="40%" height={12} />
              <Skeleton width="85%" height={18} />
              <Skeleton height={8} />
            </div>
          </div>
        ) : current ? (
          <article className="lp-continue" aria-labelledby="lp-continue-title">
            <img src={current.course.image} alt="" className="lp-continue-thumb" />
            <div className="lp-continue-body">
              <p className="lp-continue-eyebrow">Continue learning</p>
              <h2 id="lp-continue-title" className="lp-continue-title">
                {current.course.title}
              </h2>
              {current.nextLesson && <p className="lp-continue-next">Next: {current.nextLesson.title}</p>}
              <div className="lp-continue-progress">
                <span
                  className="ui-bar"
                  role="progressbar"
                  aria-label={`${current.course.title} progress`}
                  aria-valuenow={current.percent}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span style={{ width: `${current.percent}%` }} />
                </span>
                <span className="lp-card-pct">{current.percent}%</span>
              </div>
              <Link
                href={`${ROUTES.COURSES}/${current.course.id}${current.nextLesson ? `#lesson=${current.nextLesson.id}` : ''}`}
                className="ui-pill-btn"
              >
                Continue <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </article>
        ) : firstPick ? (
          <article className="lp-continue lp-continue--start" aria-labelledby="lp-start-title">
            <img src={firstPick.course.image} alt="" className="lp-continue-thumb" />
            <div className="lp-continue-body">
              <p className="lp-continue-eyebrow">A good place to start</p>
              <h2 id="lp-start-title" className="lp-continue-title">
                {firstPick.course.title}
              </h2>
              <p className="lp-continue-next">
                {firstPick.totalLessons} short lessons · {formatMinutes(firstPick.totalMinutes)}
              </p>
              <Link href={`${ROUTES.COURSES}/${firstPick.course.id}`} className="ui-pill-btn">
                View course <Icon name="arrow-right" size={15} />
              </Link>
            </div>
          </article>
        ) : null}
      </section>

      {status === 'error' && (
        <AlertBanner tone="warning" title="We couldn't open your saved progress" role="alert">
          <p>The course list still works. Your progress may be unavailable if the app was locked.</p>
          <button type="button" className="ui-pill-btn ui-pill-btn--quiet lp-retry" onClick={() => void retry()}>
            <Icon name="refresh" size={15} /> Try again
          </button>
        </AlertBanner>
      )}

      <section aria-labelledby="lp-stats-title" className="ui-section">
        <h2 id="lp-stats-title" className="visually-hidden">
          Your learning at a glance
        </h2>
        {loading ? (
          <div className="lp-stats" role="status">
            <span className="visually-hidden">Loading your learning progress…</span>
            {[0, 1, 2, 3].map((i) => (
              <Skeleton key={i} height={76} radius={16} />
            ))}
          </div>
        ) : (
          <div className="lp-stats">
            <StatCard tone="sage" icon={<Icon name="book" size={19} />} value={stats.inProgress} label="Courses in progress" />
            <StatCard
              tone="rose"
              icon={<Icon name="check" size={19} />}
              value={stats.lessonsCompleted}
              label="Lessons completed"
            />
            <StatCard
              tone="sand"
              icon={<Icon name="clock" size={19} />}
              value={formatMinutes(stats.minutesLearned)}
              label="Time learning"
              hint="Based on lesson length"
            />
            <StatCard
              tone="sage"
              icon={<Icon name="award" size={19} />}
              value={stats.certificatesEarned}
              label="Certificates ready"
              hint={stats.certificatesEarned ? 'Issued by the partner' : undefined}
            />
          </div>
        )}
      </section>

      <div className="lp-split">
        <section className="ui-section" aria-labelledby="lp-mine-title">
          <div className="ui-section-head">
            <div>
              <h2 id="lp-mine-title">My courses</h2>
              <p>Pick up where you left off.</p>
            </div>
          </div>
          {loading ? (
            <div className="lp-list" aria-hidden="true">
              {[0, 1].map((i) => (
                <Skeleton key={i} height={104} radius={16} />
              ))}
            </div>
          ) : enrolled.length ? (
            <ul className="lp-list" role="list">
              {enrolled.map((s) => (
                <li key={s.course.id}>
                  <CourseCard summary={s} variant="progress" />
                </li>
              ))}
            </ul>
          ) : (
            <div className="lp-empty">
              <span className="ui-row-icon">
                <Icon name="book" size={18} />
              </span>
              <div>
                <h3>No courses yet</h3>
                <p className="ui-muted ui-small">
                  Choose a course below to start. Starting a course only saves it on this phone. Nobody is notified.
                </p>
              </div>
            </div>
          )}
        </section>

        <section className="ui-section" aria-labelledby="lp-recent-title">
          <div className="ui-section-head">
            <div>
              <h2 id="lp-recent-title">Recent activity</h2>
              <p>Your last steps, newest first.</p>
            </div>
          </div>
          <div className="ui-panel ui-panel--plain lp-activity">
            {loading ? (
              <div className="stack-sm" aria-hidden="true">
                <Skeleton height={14} />
                <Skeleton height={14} width="80%" />
                <Skeleton height={14} width="65%" />
              </div>
            ) : recent.length ? (
              <ol className="lp-activity-list">
                {recent.map((a) => {
                  const course = courseById.get(a.courseId)!
                  const lesson = findLesson(course, a.lessonId)
                  const href = `${ROUTES.COURSES}/${course.id}${lesson ? `#lesson=${lesson.id}` : ''}`
                  return (
                    <li key={a.id}>
                      <span className={`lp-activity-dot lp-activity-dot--${a.kind}`} aria-hidden="true" />
                      <Link href={href} className="lp-activity-link">
                        <span className="lp-activity-what">
                          {ACTIVITY_TEXT[a.kind]}: {lesson ? lesson.title : course.title}
                        </span>
                        <span className="lp-activity-meta">
                          {lesson ? `${course.title} · ` : ''}
                          <time dateTime={a.at}>{relativeTime(a.at)}</time>
                        </span>
                      </Link>
                    </li>
                  )
                })}
              </ol>
            ) : (
              <p className="ui-muted ui-small">Lessons you open or finish will appear here.</p>
            )}
          </div>
        </section>
      </div>

      <section className="ui-section" aria-labelledby="lp-rec-title">
        <div className="ui-section-head">
          <div>
            <h2 id="lp-rec-title">Recommended for you</h2>
            <p>Beginner-friendly picks and next steps in tracks you have started.</p>
          </div>
        </div>

        <div className="lp-filters" role="group" aria-label="Filter recommendations by track">
          {[{ id: 'all' as const, label: 'All tracks' }, ...tracks].map((t) => (
            <button
              key={t.id}
              type="button"
              className="lp-filter"
              aria-pressed={filter === t.id}
              onClick={() => setFilter(t.id)}
            >
              {t.label}
            </button>
          ))}
        </div>

        {recommended.length ? (
          <ul className="lp-grid" role="list" aria-live="polite">
            {recommended.map((s) => (
              <li key={s.course.id}>
                <CourseCard summary={s} />
              </li>
            ))}
          </ul>
        ) : (
          <div className="lp-empty" aria-live="polite">
            <span className="ui-row-icon">
              <Icon name="award" size={18} />
            </span>
            <div>
              <h3>{filter === 'all' ? "You've started every course" : 'Nothing new in this track'}</h3>
              <p className="ui-muted ui-small">
                {filter === 'all'
                  ? 'Wonderful. Keep going with the courses in your list above.'
                  : 'You have already started every course here. Try another track.'}
              </p>
            </div>
          </div>
        )}
      </section>
    </main>
  )
}
