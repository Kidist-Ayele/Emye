'use client'

import { useEffect } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { PageContainer } from '@/components/layout'
import { Card, Icon, LinkButton, ProgressBar } from '@/components/ui'

const TILES = [
  {
    to: ROUTES.HEALING,
    title: 'Healing journey',
    hint: 'Step-by-step psychological or optional faith-based lessons offline',
  },
  {
    to: ROUTES.JOURNAL,
    title: 'Private journal',
    hint: 'PIN-locked writing stored only on this device',
  },
  {
    to: ROUTES.SUPPORT,
    title: 'Professional support directory',
    hint: 'Connect with verified counsellors or religious support via chat or audio',
  },
  {
    to: ROUTES.URGENT_CARE,
    title: 'Safety & urgent care',
    hint: 'Time-sensitive medical options (72h PEP, 5-day EC) & one-stop centres',
  },
  {
    to: ROUTES.REPORTING,
    title: 'Reporting & referrals',
    hint: 'Know your options and send a confidential report only if you choose',
  },
  {
    to: ROUTES.COURSES,
    title: 'Build your future',
    hint: 'Self-defence, financial literacy, digital & creative skills',
  },
]

export function DashboardHome() {
  const { profile } = useProfile()
  const router = useRouter()

  useEffect(() => {
    if (profile.door === 'supporter') router.replace(ROUTES.SUPPORTER)
  }, [profile.door, router])

  if (profile.door === 'supporter') return null

  return (
    <PageContainer
      eyebrow="Private session · Anonymous"
      statusLabel="Saved offline · Online for live chat"
      title="Welcome back. Take today at your own pace."
      subtitle="Everything you write stays encrypted on this device. Choose what feels right for you today."
      listenText="Welcome back. Take today at your own pace. You can continue your healing journey, write in your private journal, browse the support directory, check urgent care, or review reporting options."
    >
      <Card soft className="stack">
        <div className="row-between">
          <div>
            <span style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--primary)' }}>
              Continue your healing
            </span>
            <h2 style={{ margin: '4px 0 0' }}>Understanding your body&apos;s response</h2>
          </div>
          <LinkButton href={ROUTES.HEALING} size="sm">
            Continue lesson
          </LinkButton>
        </div>
        <ProgressBar value={1} max={3} label="1 of 3 starter steps" />
      </Card>

      <section aria-label="Your private space" className="stack">
        <h2>Your private space</h2>
        <div className="tile-grid">
          {TILES.map((t) => (
            <Card key={t.to} to={t.to} label={t.title}>
              <strong style={{ display: 'block', marginBottom: 4, fontSize: '1.05rem' }}>{t.title}</strong>
              <p className="muted" style={{ margin: 0, fontSize: '0.875rem' }}>
                {t.hint}
              </p>
            </Card>
          ))}
        </div>
      </section>

      <Card soft className="row-between">
        <div className="stack-sm" style={{ gap: 4 }}>
          <strong style={{ fontSize: '1rem' }}>Privacy, language &amp; voice accessibility</strong>
          <span className="muted" style={{ fontSize: '0.875rem' }}>
            Adjust voice mode, language, gentle reminders, or your healing path anytime.
          </span>
        </div>
        <LinkButton href={ROUTES.SETTINGS} variant="secondary" size="sm">
          <Icon name="shield" size={16} />
          <span>Settings</span>
        </LinkButton>
      </Card>
    </PageContainer>
  )
}
