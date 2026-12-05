'use client'

import { ROUTES } from '@/constants/routes'
import { getSupporterGuide } from '@/data/supporterGuides'
import { PageContainer } from '@/components/layout'
import { EmptyState } from '@/components/shared'
import { AlertBanner, Badge, Card, LinkButton } from '@/components/ui'

export function SupporterModuleView({ moduleId }: { moduleId: string }) {
  const guide = getSupporterGuide(moduleId)

  if (!guide) {
    return (
      <PageContainer narrow backTo={ROUTES.SUPPORTER} backLabel="Supporter guide" title="Guide not found">
        <EmptyState
          title="Guide not available"
          description="Return to the supporter guide to choose one of the core practical guides."
          action={<LinkButton href={ROUTES.SUPPORTER}>Back to supporter guide</LinkButton>}
        />
      </PageContainer>
    )
  }

  return (
    <PageContainer
      narrow
      backTo={ROUTES.SUPPORTER}
      backLabel="Supporter guide"
      eyebrow={`Supporter guide · ${guide.readTime}`}
      statusLabel="Works offline"
      title={guide.title}
      subtitle={guide.summary}
      listenText={`${guide.title}. ${guide.summary}. ${guide.description} ${guide.steps.join(' ')}`}
    >
      <Card className="stack">
        <p style={{ margin: 0, lineHeight: 1.6 }}>{guide.description}</p>

        <div className="stack-sm">
          <div className="row">
            <Badge tone="primary">Practical steps</Badge>
          </div>
          <ul style={{ margin: 0, paddingLeft: '1.25rem', display: 'grid', gap: '0.6rem' }}>
            {guide.steps.map((step) => (
              <li key={step} style={{ margin: 0 }}>
                {step}
              </li>
            ))}
          </ul>
        </div>
      </Card>

      <AlertBanner tone="privacy" title="Remember">
        {guide.reassurance}
      </AlertBanner>
    </PageContainer>
  )
}
