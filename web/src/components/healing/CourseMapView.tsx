'use client'

import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { healingService } from '@/services/healing.service'
import { PageContainer } from '@/components/layout'
import { Badge, Card, LinkButton, Placeholder } from '@/components/ui'

export function CourseMapView({ pathId }: { pathId?: string }) {
  const { profile } = useProfile()
  const activePath = pathId ?? profile.faithPath ?? 'neutral'
  const lessons = healingService.getLessons()

  return (
    <PageContainer
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow={`Healing path · ${activePath}`}
      statusLabel="Works offline"
      title="Healing journey"
      subtitle="A gentle step-by-step course co-designed with psychological professionals and faith leaders."
    >
      <div className="stack">
        {lessons.map((l) => (
          <Card key={l.id} to={`${ROUTES.HEALING}/lesson/${l.id}`} label={l.title} className="row-between">
            <div className="stack-sm" style={{ gap: 4 }}>
              <div className="row" style={{ gap: '0.5rem' }}>
                <Badge tone="primary">Step {l.step}</Badge>
                <span className="muted mono" style={{ fontSize: '0.75rem' }}>
                  {l.durationMinutes} min
                </span>
              </div>
              <strong>{l.title}</strong>
              <span className="muted" style={{ fontSize: '0.875rem' }}>
                {l.summary}
              </span>
            </div>
            <LinkButton href={`${ROUTES.HEALING}/lesson/${l.id}`} size="sm" variant="secondary">
              Open
            </LinkButton>
          </Card>
        ))}
      </div>
      <Placeholder feature="Healing journey">
        <span>Content template in src/data/lessons.json</span>
      </Placeholder>
    </PageContainer>
  )
}
