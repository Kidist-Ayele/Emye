'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { emit } from '@/lib/events'
import { Offline } from '@/services/api'
import { reportingService } from '@/services/reporting.service'
import type { Service } from '@/types/safety.types'
import { PageContainer } from '@/components/layout'
import { AlertBanner, Button, Card, Icon, Input, LinkButton, Select, Textarea } from '@/components/ui'

export function ReportFormView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const serviceId = searchParams.get('serviceId') ?? 'svc-osc-1'

  const [service, setService] = useState<Service | null>(null)
  const [whenText, setWhenText] = useState('')
  const [whereText, setWhereText] = useState('')
  const [helpNeeded, setHelpNeeded] = useState('')
  const [contactPreference, setContactPreference] = useState<'none' | 'in_app' | 'phone_call'>('in_app')
  const [phone, setPhone] = useState('')
  const [step, setStep] = useState<'form' | 'consent'>('form')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    reportingService
      .getServices()
      .then((list) => {
        const found = list.find((s) => s.id === serviceId) ?? list[0] ?? null
        setService(found)
      })
      .catch(() => undefined)
  }, [serviceId])

  const sharedFields: Record<string, string> = {}
  if (whenText.trim()) sharedFields.when = whenText.trim()
  if (whereText.trim()) sharedFields.where = whereText.trim()
  if (helpNeeded.trim()) sharedFields.supportRequested = helpNeeded.trim()
  if (contactPreference === 'phone_call' && phone.trim()) sharedFields.phone = phone.trim()

  const serviceName = service?.name ?? serviceId
  const consentText = `I consent to send the selected details (${
    Object.keys(sharedFields).length > 0 ? Object.keys(sharedFields).join(', ') : 'contact preference only'
  }) confidentially to ${serviceName} with contact preference "${contactPreference}".`

  async function submitReport() {
    setError('')
    setBusy(true)
    try {
      const report = await reportingService.createReport({
        serviceId: service?.id ?? serviceId,
        shared: sharedFields,
        contactPreference,
        consent: { given: true, text: consentText },
      })
      emit('report.sent', { reportId: report.id })
      router.push(ROUTES.REPORTING_STATUS)
    } catch (e) {
      if (e instanceof Offline) {
        setError('An internet connection is needed to submit a confidential report. You can call a centre directly from the directory.')
      } else {
        setError(e instanceof Error ? e.message : 'Could not send report.')
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageContainer
      narrow
      backTo={ROUTES.REPORTING}
      backLabel="Back to options"
      eyebrow="Optional confidential referral"
      title={step === 'consent' ? 'Review & give consent' : `Prepare report for ${serviceName}`}
      subtitle="Share only what you feel comfortable sharing. Every field is optional."
    >
      {error && <AlertBanner tone="danger">{error}</AlertBanner>}

      {step === 'form' ? (
        <Card className="stack">
          <Input
            label="When did this happen? (optional)"
            placeholder="e.g., Last week, or leave blank"
            value={whenText}
            onChange={(e) => setWhenText(e.target.value)}
          />
          <Input
            label="City or general area (optional)"
            placeholder="e.g., Hawassa or Addis Ababa"
            value={whereText}
            onChange={(e) => setWhereText(e.target.value)}
          />
          <Textarea
            label="What kind of support would help right now? (optional)"
            placeholder="e.g., Medical care, legal information, safe shelter, or counselling"
            value={helpNeeded}
            onChange={(e) => setHelpNeeded(e.target.value)}
          />
          <Select
            label="How would you prefer to be contacted?"
            value={contactPreference}
            onChange={(e) => setContactPreference(e.target.value as typeof contactPreference)}
          >
            <option value="in_app">In-app status updates only (anonymous)</option>
            <option value="none">No follow-up contact</option>
            <option value="phone_call">Phone call (only if you enter a safe number)</option>
          </Select>

          {contactPreference === 'phone_call' && (
            <Input
              label="Safe phone number"
              hint="Only enter a number that is safe for someone to call."
              type="tel"
              value={phone}
              onChange={(e) => setPhone(e.target.value)}
            />
          )}

          <div className="row-between">
            <LinkButton href={ROUTES.REPORTING} variant="ghost">
              Cancel
            </LinkButton>
            <Button onClick={() => setStep('consent')}>Review consent before sending</Button>
          </div>
        </Card>
      ) : (
        <Card className="stack">
          <AlertBanner tone="privacy" title="Exact details that will be shared">
            Nothing else is sent. Only <strong>{serviceName}</strong> will receive this referral.
          </AlertBanner>

          <div className="stack-sm">
            <p style={{ margin: 0 }}>
              <strong>Receiving service:</strong> {serviceName}
            </p>
            <p style={{ margin: 0 }}>
              <strong>Contact preference:</strong> {contactPreference.replace('_', ' ')}
            </p>
            {Object.entries(sharedFields).length === 0 ? (
              <p className="muted" style={{ margin: 0 }}>
                No extra personal details included.
              </p>
            ) : (
              Object.entries(sharedFields).map(([k, v]) => (
                <p key={k} style={{ margin: 0 }}>
                  <strong>{k}:</strong> {v}
                </p>
              ))
            )}
          </div>

          <Card soft>
            <p style={{ margin: 0, fontSize: '0.9rem' }}>
              <strong>Consent statement:</strong> {consentText}
            </p>
          </Card>

          <div className="row-between">
            <Button variant="ghost" onClick={() => setStep('form')}>
              Go back &amp; edit
            </Button>
            <Button disabled={busy} onClick={submitReport}>
              <Icon name="lock" size={16} />
              <span>{busy ? 'Sending…' : 'I consent · Send confidentially'}</span>
            </Button>
          </div>
        </Card>
      )}
    </PageContainer>
  )
}
