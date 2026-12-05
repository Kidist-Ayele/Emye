'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { useLock } from '@/contexts/LockContext'
import { isValidPin, sanitizeDigits } from '@/lib/validations'
import { Button, Card, TextInput } from '@/components/ui'
import { DesktopLanding } from './DesktopLanding'

const FAKE_NOTES = [
  { title: 'Groceries', preview: 'Teff flour, tomatoes, onions, cooking oil, lentils' },
  { title: 'Lecture 4 summary', preview: 'Review chapter 3 notes before Friday quiz' },
  { title: 'Birthday ideas', preview: 'Handwoven scarf, coffee beans, small notebook' },
  { title: 'Library books', preview: 'Return biology textbook by Tuesday afternoon' },
]

export function PinGate() {
  const { status, createPin, unlock } = useLock()
  const { profile, ready } = useProfile()
  const router = useRouter()
  const [showPin, setShowPin] = useState(false)
  const [mounted, setMounted] = useState(false)
  const [isDesktopWeb, setIsDesktopWeb] = useState(false)
  const taps = useRef(0)

  useEffect(() => {
    setMounted(true)
    const mqWidth = window.matchMedia('(min-width: 861px)')
    const mqStandalone = window.matchMedia('(display-mode: standalone)')

    const evaluate = () => {
      const nav = window.navigator as { standalone?: boolean }
      const installedPwa = mqStandalone.matches || nav.standalone === true
      setIsDesktopWeb(mqWidth.matches && !installedPwa)
    }

    evaluate()
    mqWidth.addEventListener('change', evaluate)
    mqStandalone.addEventListener('change', evaluate)
    return () => {
      mqWidth.removeEventListener('change', evaluate)
      mqStandalone.removeEventListener('change', evaluate)
    }
  }, [])

  useEffect(() => {
    if (status === 'unlocked' && ready) {
      if (!profile.onboarded) router.replace(ROUTES.ONBOARDING.LANGUAGE)
      else router.replace(profile.door === 'supporter' ? ROUTES.SUPPORTER : ROUTES.DASHBOARD)
    }
  }, [status, ready, profile, router])

  if (!mounted || status === 'loading') return null

  if (showPin) {
    return (
      <PinPad
        mode={status === 'new' ? 'create' : 'unlock'}
        onDone={
          status === 'new'
            ? async (pin) => (await createPin(pin), true)
            : unlock
        }
        onCancel={() => setShowPin(false)}
      />
    )
  }

  // Desktop browser (non-standalone PWA): show SeneBel landing page until Sign Up is clicked.
  if (isDesktopWeb) {
    return <DesktopLanding onEnterPin={() => setShowPin(true)} />
  }

  // Mobile app / installed PWA: disguised Notes app flow.
  if (status === 'new') {
    return <PinPad mode="create" onDone={async (pin) => (await createPin(pin), true)} />
  }

  return (
    <main id="main-content" className="screen screen-narrow stack">
      <div className="row-between">
        <h1
          onClick={() => {
            taps.current += 1
            if (taps.current >= 3) {
              taps.current = 0
              setShowPin(true)
            }
          }}
          style={{ cursor: 'default', userSelect: 'none' }}
        >
          Notes
        </h1>
        <span className="muted mono" style={{ fontSize: '0.8125rem' }}>
          {FAKE_NOTES.length} notes
        </span>
      </div>

      <div className="stack">
        {FAKE_NOTES.map((n) => (
          <Card key={n.title}>
            <strong style={{ display: 'block', marginBottom: 4 }}>{n.title}</strong>
            <span className="muted" style={{ fontSize: '0.9rem' }}>
              {n.preview}
            </span>
          </Card>
        ))}
      </div>
    </main>
  )
}

function PinPad({
  mode,
  onDone,
  onCancel,
}: {
  mode: 'create' | 'unlock'
  onDone: (pin: string) => Promise<boolean>
  onCancel?: () => void
}) {
  const [pin, setPin] = useState('')
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)

  const title =
    mode === 'unlock'
      ? 'Enter PIN'
      : first === null
        ? 'Create a PIN (4–6 digits)'
        : 'Enter the same PIN again'

  async function submit() {
    if (!isValidPin(pin)) return
    setError('')
    if (mode === 'create' && first === null) {
      setFirst(pin)
      setPin('')
      return
    }
    if (mode === 'create' && first !== pin) {
      setError('The PINs did not match. Try again.')
      setFirst(null)
      setPin('')
      return
    }
    setBusy(true)
    const ok = await onDone(pin)
    setBusy(false)
    if (!ok) {
      setError('Wrong PIN')
      setPin('')
    }
  }

  return (
    <main id="main-content" className="screen screen-narrow stack" aria-label={title}>
      {mode === 'create' && first === null && (
        <Card soft>
          <p className="muted" style={{ fontSize: '0.9375rem' }}>
            This app looks like a notes app on mobile. To open it next time, tap the word “Notes” three times, then enter your PIN.
          </p>
        </Card>
      )}
      <h1>{title}</h1>
      <TextInput
        label="PIN"
        inputMode="numeric"
        type="password"
        autoComplete="off"
        maxLength={6}
        value={pin}
        error={error || undefined}
        onChange={(e) => setPin(sanitizeDigits(e.target.value))}
        onKeyDown={(e) => e.key === 'Enter' && submit()}
        style={{
          fontSize: 28,
          letterSpacing: 12,
          textAlign: 'center',
        }}
        autoFocus
      />
      <Button block disabled={!isValidPin(pin) || busy} onClick={submit}>
        {mode === 'unlock' ? 'Open' : 'Continue'}
      </Button>
      {onCancel && (
        <Button variant="ghost" block onClick={onCancel}>
          Back
        </Button>
      )}
    </main>
  )
}
