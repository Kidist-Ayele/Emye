'use client'

import { ROUTES } from '@/constants/routes'
import { PageContainer } from '@/components/layout'
import { Card, Placeholder } from '@/components/ui'

export function SupporterModuleView({ moduleId }: { moduleId: string }) {
  return (
    <PageContainer
      narrow
      backTo={ROUTES.SUPPORTER}
      backLabel="Supporter guide"
      eyebrow={`Module · ${moduleId}`}
      title="Supporting with care"
    >
      <Card>
        <Placeholder feature="supporter-guide">
          <span>Module reader &amp; audio playback</span>
        </Placeholder>
      </Card>
    </PageContainer>
  )
}
