'use client'

import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { PageContainer } from '@/components/layout'
import { AlertBanner, Card, Placeholder } from '@/components/ui'

const MODULES = [
  { id: 'listen', title: 'Listen without blame', summary: 'How your first response shapes healing.' },
  { id: 'avoid', title: 'What not to say', summary: 'Avoiding self-blame and harmful myths, even when well meant.' },
  { id: 'care', title: 'Helping her get care', summary: 'Supporting her choices without taking control away.' },
]

export function SupporterHomeView() {
  const { profile } = useProfile()

  return (
    <PageContainer
      eyebrow={profile.nickname ? `${profile.nickname} · Supporter guide` : 'Supporter guide · Separate from survivor data'}
      statusLabel="Works offline"
      title={profile.nickname ? `Welcome, ${profile.nickname}` : 'How to support someone you love'}
      subtitle="Practical guidance for parents, friends, and community members. This app never contacts a survivor's family."
    >
      <AlertBanner tone="privacy" title="Privacy boundary">
        Supporter content is completely isolated from survivor data and never notifies anyone.
      </AlertBanner>
      <div className="stack">
        {MODULES.map((m) => (
          <Card key={m.id} to={`${ROUTES.SUPPORTER}/${m.id}`} label={m.title}>
            <strong style={{ display: 'block', marginBottom: 4 }}>{m.title}</strong>
            <span className="muted" style={{ fontSize: '0.875rem' }}>
              {m.summary}
            </span>
          </Card>
        ))}
      </div>
      <Placeholder feature="Supporter guide">
        <span>Guide modules template in src/data/supporter-modules.json</span>
      </Placeholder>
    </PageContainer>
  )
}
