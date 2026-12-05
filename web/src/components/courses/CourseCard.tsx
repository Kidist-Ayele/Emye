import Link from 'next/link'
import { ROUTES } from '@/constants/routes'
import { formatMinutes } from '@/lib/learning'
import { coursesService } from '@/services/courses.service'
import type { CourseProgressSummary } from '@/types/course.types'
import { Icon } from '@/components/ui'
import { LEVEL_LABEL } from './courseLabels'

export function trackLabel(track: string): string {
  return coursesService.getTracks().find((t) => t.id === track)?.label ?? track
}

/**
 * One course as a card. `progress` shows completion for enrolled courses;
 * `catalogue` shows the cover image and course facts for discovery.
 */
export function CourseCard({
  summary,
  variant = 'catalogue',
}: {
  summary: CourseProgressSummary
  variant?: 'progress' | 'catalogue'
}) {
  const { course, percent, completedLessons, totalLessons, status, nextLesson } = summary
  const href = `${ROUTES.COURSES}/${course.id}`

  if (variant === 'progress') {
    const done = status === 'completed'
    return (
      <Link href={href} className="lp-card lp-card--progress">
        <img src={course.image} alt="" className="lp-card-thumb" />
        <span className="lp-card-body">
          <span className="lp-card-top">
            <span className="ui-tag ui-tag--forest">{trackLabel(course.track)}</span>
            {done ? (
              <span className="ui-tag ui-tag--done">
                <Icon name="check" size={13} /> Completed
              </span>
            ) : (
              <span className="ui-tag">In progress</span>
            )}
          </span>
          <span className="lp-card-title">{course.title}</span>
          <span className="lp-card-progress">
            <span
              className="ui-bar"
              role="progressbar"
              aria-label={`${course.title} progress`}
              aria-valuenow={percent}
              aria-valuemin={0}
              aria-valuemax={100}
            >
              <span style={{ width: `${percent}%` }} />
            </span>
            <span className="lp-card-pct">{percent}%</span>
          </span>
          <span className="lp-card-foot">
            {completedLessons} of {totalLessons} lessons
            {!done && nextLesson && <> · Next: {nextLesson.title}</>}
          </span>
        </span>
        <Icon name="chevron-right" size={18} className="lp-card-chevron" />
      </Link>
    )
  }

  return (
    <Link href={href} className="lp-card lp-card--catalogue">
      <span className="lp-card-media">
        <img src={course.image} alt="" className="lp-card-img" />
        <span className="ui-tag ui-tag--forest lp-card-track">{trackLabel(course.track)}</span>
      </span>
      <span className="lp-card-body">
        <span className="lp-card-title">{course.title}</span>
        <span className="lp-card-summary">{course.summary}</span>
        <span className="ui-meta-row">
          <span>
            <Icon name="layers" size={14} /> {totalLessons} lessons
          </span>
          <span>
            <Icon name="clock" size={14} /> {formatMinutes(summary.totalMinutes)}
          </span>
          <span>{LEVEL_LABEL[course.level]}</span>
          {course.certificate && (
            <span>
              <Icon name="award" size={14} /> Certificate
            </span>
          )}
        </span>
      </span>
    </Link>
  )
}
