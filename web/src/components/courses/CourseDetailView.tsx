'use client'

import { ROUTES } from '@/constants/routes'
import { coursesService } from '@/services/courses.service'
import { PageContainer } from '@/components/layout'
import { Card, Placeholder } from '@/components/ui'

export function CourseDetailView({ courseId }: { courseId: string }) {
  const course = coursesService.getCourseById(courseId)

  return (
    <PageContainer
      narrow
      backTo={ROUTES.COURSES}
      backLabel="All courses"
      eyebrow={course ? `${course.track} · ${course.duration}` : 'Course'}
      title={course?.title ?? 'Course details'}
      subtitle={course?.summary}
    >
      <Card>
        <Placeholder feature="skills">
          <span>Course details &amp; offline lesson download</span>
        </Placeholder>
      </Card>
    </PageContainer>
  )
}
