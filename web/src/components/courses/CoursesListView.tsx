'use client'

import { ROUTES } from '@/constants/routes'
import { coursesService } from '@/services/courses.service'
import { PageContainer } from '@/components/layout'
import { Badge, Card, Placeholder } from '@/components/ui'

export function CoursesListView() {
  const courses = coursesService.getCourses()

  return (
    <PageContainer
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow="Personal growth"
      statusLabel="Offline-ready"
      title="Build your future"
      subtitle="Practical courses in safety & self-defence, money & business, digital skills, and creative work."
    >
      <div className="tile-grid">
        {courses.map((c) => (
          <Card key={c.id} to={`${ROUTES.COURSES}/${c.id}`} label={c.title} className="stack-sm">
            <div className="row-between">
              <Badge tone="primary">{c.track}</Badge>
              <span className="muted mono" style={{ fontSize: '0.75rem' }}>
                {c.duration}
              </span>
            </div>
            <strong>{c.title}</strong>
            <span className="muted" style={{ fontSize: '0.875rem' }}>
              {c.summary}
            </span>
          </Card>
        ))}
      </div>
      <Placeholder feature="Skills & courses">
        <span>Course tracks template in src/data/courses.json</span>
      </Placeholder>
    </PageContainer>
  )
}
