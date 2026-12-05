'use client'

import { useEffect, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { reportingService } from '@/services/reporting.service'
import { FALLBACK_SERVICES } from '@/services/safety.service'
import type { Service } from '@/types/safety.types'
import { PageContainer } from '@/components/layout'
import { AudioPlayer } from '@/components/shared'
import { AlertBanner, Badge, Card, Icon, LinkButton } from '@/components/ui'

const WHAT_HAPPENS_NEXT: Record<Service['kind'], string> = {
  one_stop_centre: 'Connects you to medical care, counselling, and optional legal or police support under one roof.',
  legal_aid: 'Provides free, confidential advice on your rights and options without forcing you to file a court case.',
  health: 'Provides confidential medical care and referrals. Medical care never requires a police report.',
  shelter: 'Assesses safe temporary housing options confidentially.',
  police: 'Helps initiate an official police report only when you explicitly request one.',
}

export function ReportingDirectory() {
  const [services, setServices] = useState<Service[]>(FALLBACK_SERVICES)
  const [offline, setOffline] = useState(false)

  useEffect(() => {
    reportingService
      .getServices()
      .then((data) => {
        if (data.length > 0) setServices(data)
      })
      .catch(() => setOffline(true))
  }, [])

  return (
    <PageContainer
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow="Know your options · Zero pressure"
      statusLabel={offline ? 'Offline guide' : 'Confidential referral'}
      title="Reporting & referral options"
      subtitle="Healing always comes first. You never have to report. If and when you choose, you can review services here and send a confidential report to one service you pick—after seeing exactly what is shared."
    >
      <AudioPlayer
        title="Listen to reporting & referral options"
        textToRead="Only if and when you choose. You never have to report. If you decide to share information with one service, you review every detail on a consent screen first and can withdraw at any time."
      />

      <AlertBanner tone="privacy" title="Your choice at every step">
        Reports are sent only to the single service you select, and only after your explicit consent. You can withdraw a report anytime.
      </AlertBanner>

      <div className="row">
        <LinkButton href={ROUTES.REPORTING_STATUS} variant="secondary" size="sm">
          View or withdraw sent reports
        </LinkButton>
        <LinkButton href={ROUTES.URGENT_CARE} variant="soft" size="sm">
          See medical care (no report needed)
        </LinkButton>
      </div>

      <section className="stack" aria-label="Services and what happens next">
        <h2>Where you can get support or report (demo directory)</h2>
        <div className="tile-grid">
          {services.map((s) => (
            <Card key={s.id} className="stack">
              <div className="row-between">
                <Badge tone="primary">{s.kind.replace(/_/g, ' ')}</Badge>
                <span className="muted mono" style={{ fontSize: '0.75rem' }}>
                  {s.hours}
                </span>
              </div>

              <div className="stack-sm" style={{ gap: 4 }}>
                <h3 style={{ margin: 0 }}>{s.name}</h3>
                <p className="muted" style={{ fontSize: '0.875rem', margin: 0 }}>
                  {s.city} · {s.description}
                </p>
                <p style={{ fontSize: '0.875rem', margin: 0 }}>
                  <strong>What happens next:</strong> {WHAT_HAPPENS_NEXT[s.kind]}
                </p>
              </div>

              <div className="row-between" style={{ marginTop: 'auto' }}>
                <a className="btn secondary sm" href={`tel:${s.phone}`}>
                  <Icon name="phone" size={15} />
                  <span className="mono">{s.phone}</span>
                </a>
                <LinkButton href={`${ROUTES.REPORTING_FORM}?serviceId=${encodeURIComponent(s.id)}`} size="sm">
                  Choose service
                </LinkButton>
              </div>
            </Card>
          ))}
        </div>
      </section>
    </PageContainer>
  )
}
