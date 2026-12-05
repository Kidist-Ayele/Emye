'use client'

import { useEffect, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { FALLBACK_SERVICES, safetyService } from '@/services/safety.service'
import type { Service } from '@/types/safety.types'
import { PageContainer } from '@/components/layout'
import { AudioPlayer } from '@/components/shared'
import { AlertBanner, Badge, Card, Icon, LinkButton } from '@/components/ui'

export function UrgentCareView() {
  const [centres, setCentres] = useState<Service[]>(
    FALLBACK_SERVICES.filter((s) => s.kind === 'one_stop_centre' || s.kind === 'health'),
  )

  useEffect(() => {
    safetyService
      .getServices()
      .then((list) => {
        const medical = list.filter((s) => s.kind === 'one_stop_centre' || s.kind === 'health')
        if (medical.length > 0) setCentres(medical)
      })
      .catch(() => undefined)
  }, [])

  return (
    <PageContainer
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow="Time-sensitive health care"
      statusLabel="Works offline"
      title="Urgent care"
      subtitle="If what happened was in the last few days, getting medical care early can protect your health. You do not need to report to the police to receive medical care."
    >
      <AudioPlayer
        title="Listen to urgent care options"
        textToRead="Urgent medical care options. Post-exposure HIV prevention medicine works best within 72 hours. Emergency contraception works within 5 days. Receiving medical care never requires filing a police report."
      />

      <div className="tile-grid">
        <Card soft className="stack-sm">
          <Badge tone="warning">Within 72 hours (3 days)</Badge>
          <h2>HIV prevention medicine (PEP)</h2>
          <p className="muted" style={{ fontSize: '0.9375rem' }}>
            Post-exposure prophylaxis (PEP) helps prevent HIV infection when started as soon as possible, within 72 hours.
          </p>
        </Card>

        <Card soft className="stack-sm">
          <Badge tone="warning">Within 120 hours (5 days)</Badge>
          <h2>Emergency contraception</h2>
          <p className="muted" style={{ fontSize: '0.9375rem' }}>
            Emergency contraception and preventive care for other infections are available at clinics and one-stop centres.
          </p>
        </Card>
      </div>

      <AlertBanner tone="privacy" title="Your right to medical care without reporting">
        You can ask for medical care at a clinic or one-stop centre without making a police report. Whether or when to report is always your choice.
      </AlertBanner>

      <section className="stack" aria-label="Medical centres and one-stop centres">
        <h2>Nearest clinics &amp; one-stop centres (demo directory)</h2>
        <div className="stack">
          {centres.map((c) => (
            <Card key={c.id} className="row-between">
              <div className="stack-sm" style={{ gap: 4, flex: '1 1 260px' }}>
                <div className="row" style={{ gap: '0.5rem' }}>
                  <strong>{c.name}</strong>
                  <Badge tone="primary">{c.hours}</Badge>
                </div>
                <span className="muted" style={{ fontSize: '0.875rem' }}>
                  {c.city} · {c.description}
                </span>
              </div>
              <a className="btn secondary sm" href={`tel:${c.phone}`}>
                <Icon name="phone" size={16} />
                <span className="mono">{c.phone}</span>
              </a>
            </Card>
          ))}
        </div>
      </section>

      <div className="row">
        <LinkButton href={ROUTES.SAFETY} variant="danger">
          <Icon name="alert" size={16} />
          <span>Emergency safety contacts</span>
        </LinkButton>
        <LinkButton href={ROUTES.SUPPORT} variant="secondary">
          Talk to a counsellor
        </LinkButton>
      </div>
    </PageContainer>
  )
}
