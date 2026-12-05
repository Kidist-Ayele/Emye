'use client'

import { useEffect, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { Offline } from '@/services/api'
import { reportingService } from '@/services/reporting.service'
import type { Report } from '@/types/safety.types'
import { PageContainer } from '@/components/layout'
import { EmptyState } from '@/components/shared'
import { AlertBanner, Badge, Button, Card, LinkButton, Loader } from '@/components/ui'

export function ReportStatusView() {
  const [reports, setReports] = useState<Report[]>([])
  const [loading, setLoading] = useState(true)
  const [offline, setOffline] = useState(false)
  const [busyId, setBusyId] = useState<string | null>(null)

  useEffect(() => {
    reportingService
      .listMyReports()
      .then(setReports)
      .catch((e) => {
        if (e instanceof Offline) setOffline(true)
      })
      .finally(() => setLoading(false))
  }, [])

  async function withdraw(id: string) {
    setBusyId(id)
    try {
      const updated = await reportingService.withdrawReport(id)
      setReports((prev) => prev.map((r) => (r.id === id ? updated : r)))
    } finally {
      setBusyId(null)
    }
  }

  return (
    <PageContainer
      narrow
      backTo={ROUTES.REPORTING}
      backLabel="Back to options"
      eyebrow="Your confidential referrals"
      title="Sent reports & status"
      subtitle="You stay in control. You can withdraw a report at any time, which removes the details you shared."
    >
      {offline && (
        <AlertBanner tone="warning" title="Offline">
          Connect to the internet to check status updates or withdraw a report.
        </AlertBanner>
      )}

      {loading ? (
        <Loader label="Loading your reports…" />
      ) : reports.length === 0 ? (
        <EmptyState
          title="No reports sent"
          description="Reporting is always optional. If you ever choose to connect with a service, its status will appear here."
          action={
            <LinkButton href={ROUTES.REPORTING} variant="secondary" size="sm">
              Explore options
            </LinkButton>
          }
        />
      ) : (
        <div className="stack">
          {reports.map((r) => (
            <Card key={r.id} className="stack-sm">
              <div className="row-between">
                <strong className="mono" style={{ fontSize: '0.875rem' }}>
                  Service: {r.serviceId}
                </strong>
                <Badge tone={r.status === 'withdrawn' ? 'neutral' : 'primary'}>
                  {r.status.replace('_', ' ')}
                </Badge>
              </div>
              <span className="muted" style={{ fontSize: '0.8125rem' }}>
                Updated {new Date(r.updatedAt).toLocaleString()}
              </span>
              {r.status !== 'withdrawn' && (
                <div>
                  <Button
                    variant="ghost"
                    size="sm"
                    disabled={busyId === r.id}
                    onClick={() => withdraw(r.id)}
                  >
                    {busyId === r.id ? 'Withdrawing…' : 'Withdraw report'}
                  </Button>
                </div>
              )}
            </Card>
          ))}
        </div>
      )}
    </PageContainer>
  )
}
