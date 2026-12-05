'use client'

import { useEffect, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { emit } from '@/lib/events'
import { safetyService } from '@/services/safety.service'
import type { CrisisResult } from '@/types/safety.types'
import { PageContainer } from '@/components/layout'
import { AlertBanner, Badge, Button, Card, Icon } from '@/components/ui'

export function SafetyScreen() {
  const router = useRouter()
  const onlineBrowser = useOnlineStatus()
  const contacts = safetyService.getEmergencyContacts()

  const [counsellorOnline, setCounsellorOnline] = useState<boolean | null>(null)
  const [result, setResult] = useState<CrisisResult | null>(null)
  const [offline, setOffline] = useState(false)
  const [busy, setBusy] = useState(false)

  useEffect(() => {
    if (!onlineBrowser) {
      setOffline(true)
      return
    }
    safetyService
      .getCrisisStatus()
      .then((s) => setCounsellorOnline(s.counsellorOnline))
      .catch(() => setOffline(true))
  }, [onlineBrowser])

  async function talkNow() {
    setBusy(true)
    try {
      const r = await safetyService.raiseCrisis()
      setResult(r)
      emit('crisis.raised', { counsellorOnline: r.counsellorOnline })
      if (r.session) router.push(`${ROUTES.SUPPORT_SESSION}?id=${encodeURIComponent(r.session.id)}`)
    } catch {
      setOffline(true)
    } finally {
      setBusy(false)
    }
  }

  async function markSafe() {
    if (result?.alert?.id) {
      await safetyService.markSafe(result.alert.id).catch(() => undefined)
    }
    router.back()
  }

  return (
    <PageContainer
      narrow
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow="Human support · Always available"
      statusLabel={offline ? 'Offline contacts ready' : 'Support ready'}
      title="You are not alone"
      subtitle="If you are in danger right now, reach a person or call one of these emergency contacts. AI never handles a crisis."
      listenText="You are not alone. If you are in danger right now, reach a counsellor or call an emergency contact below."
    >
      {!offline && counsellorOnline && !result && (
        <Button block size="lg" disabled={busy} onClick={talkNow}>
          <Icon name="chat" size={18} />
          <span>{busy ? 'Connecting...' : 'Talk to a counsellor now'}</span>
        </Button>
      )}

      {(offline || counsellorOnline === false) && (
        <AlertBanner tone="warning" title="No counsellor is online right now (or you are offline)">
          Please call one of the emergency numbers below. When a counsellor is online, a follow-up is scheduled within 24 hours.
        </AlertBanner>
      )}

      <div className="stack">
        {contacts.map((c) => (
          <Card key={c.label + c.number} className="row-between">
            <div className="stack-sm" style={{ gap: 2 }}>
              <div className="row" style={{ gap: '0.5rem' }}>
                <strong>{c.label}</strong>
                {!c.confirmed && <Badge tone="warning">To confirm</Badge>}
              </div>
              <span className="muted" style={{ fontSize: '0.875rem' }}>
                {c.note}
              </span>
            </div>
            {c.confirmed ? (
              <a className="btn secondary sm" href={`tel:${c.number}`}>
                <Icon name="phone" size={16} />
                <span className="mono">{c.number}</span>
              </a>
            ) : (
              <span className="mono" style={{ fontSize: '1.125rem', fontWeight: 700 }}>
                {c.number}
              </span>
            )}
          </Card>
        ))}
      </div>

      <Button variant="ghost" block onClick={markSafe}>
        I&apos;m safe now
      </Button>
    </PageContainer>
  )
}
