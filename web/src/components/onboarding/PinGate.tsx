'use client'

import { useEffect, useId, useRef, useState, type FormEvent } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { useLock } from '@/contexts/LockContext'
import { isValidPin, sanitizeDigits } from '@/lib/validations'
import { Card } from '@/components/ui'
import { DesktopLanding } from './DesktopLanding'
import './PinGate.css'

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

  // Desktop browser (non-standalone PWA): show ኀላዊ landing page until Sign Up is clicked.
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

function ShieldLockEmblem() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path
        d="M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.8L12 2.5Z"
        stroke="currentColor"
        strokeWidth="1.9"
        strokeLinejoin="round"
      />
      <rect x="8.75" y="10.75" width="6.5" height="5.25" rx="1.2" fill="currentColor" />
      <path d="M10.25 10.75V9.1a1.75 1.75 0 0 1 3.5 0v1.65" stroke="currentColor" strokeWidth="1.65" strokeLinecap="round" />
    </svg>
  )
}

function EmbossedLeavesBg() {
  return (
    <svg viewBox="0 0 260 112" fill="none" className="pin-botanical-bg" aria-hidden="true">
      <path d="M130 96V18" stroke="currentColor" strokeWidth="1.5" strokeLinecap="round" />
      <path d="M128 84C102 72 86 52 80 26c22 8 38 26 48 58Z" stroke="currentColor" strokeWidth="1.4" fill="currentColor" fillOpacity="0.16" />
      <path d="M132 84C158 72 174 52 180 26c-22 8-38 26-48 58Z" stroke="currentColor" strokeWidth="1.4" fill="currentColor" fillOpacity="0.16" />
      <path d="M114 78C86 78 64 66 50 44c22-2 46 10 64 34Z" stroke="currentColor" strokeWidth="1.3" fill="currentColor" fillOpacity="0.12" />
      <path d="M146 78C174 78 196 66 210 44c-22-2-46 10-64 34Z" stroke="currentColor" strokeWidth="1.3" fill="currentColor" fillOpacity="0.12" />
      <path d="M130 56c-12-16-14-32-6-48 10 12 12 30 6 48Z" stroke="currentColor" strokeWidth="1.3" fill="currentColor" fillOpacity="0.14" />
    </svg>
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
  const inputId = useId()
  const inputRef = useRef<HTMLInputElement>(null)
  const [pin, setPin] = useState('')
  const [first, setFirst] = useState<string | null>(null)
  const [error, setError] = useState('')
  const [busy, setBusy] = useState(false)
  const [focused, setFocused] = useState(true)

  const title =
    mode === 'unlock'
      ? 'Enter PIN'
      : first === null
        ? 'Create a PIN'
        : 'Confirm PIN'

  const subtitle =
    mode === 'unlock'
      ? 'Enter your private PIN to unlock your notes.'
      : first === null
        ? 'Choose a 4–6 digit PIN to lock your notes.'
        : 'Enter the same PIN again to confirm.'

  async function submit(e?: FormEvent) {
    e?.preventDefault()
    if (!isValidPin(pin)) {
      setError('Enter 4 to 6 digits.')
      inputRef.current?.focus()
      return
    }
    setError('')
    if (mode === 'create' && first === null) {
      setFirst(pin)
      setPin('')
      inputRef.current?.focus()
      return
    }
    if (mode === 'create' && first !== pin) {
      setError('The PINs did not match. Try again.')
      setFirst(null)
      setPin('')
      inputRef.current?.focus()
      return
    }
    setBusy(true)
    const ok = await onDone(pin)
    setBusy(false)
    if (!ok) {
      setError('Wrong PIN')
      setPin('')
      inputRef.current?.focus()
    }
  }

  const activeIndex = Math.min(pin.length, 5)

  return (
    <main id="main-content" className="pin-stage" aria-label={title}>
      <section className="pin-card">
        <div className="pin-card-glow" aria-hidden="true" />
        <EmbossedLeavesBg />

        <div className="pin-emblem" aria-hidden="true">
          <span className="pin-emblem-inner">
            <ShieldLockEmblem />
          </span>
        </div>

        <h1 className="pin-title">{title}</h1>
        <p className="pin-subtitle">{subtitle}</p>

        {mode === 'create' && first === null && (
          <div className="pin-hint-box">
            This app looks like a notes app on mobile. To open it next time, tap the word &ldquo;Notes&rdquo; three times, then enter your PIN.
          </div>
        )}

        <form className="pin-form" onSubmit={submit} noValidate>
          <label className="pin-field-label" htmlFor={inputId}>
            PIN
          </label>

          <div className="pin-boxes-wrap" onClick={() => inputRef.current?.focus()}>
            <div className="pin-boxes-grid" aria-hidden="true">
              {Array.from({ length: 6 }).map((_, idx) => {
                const filled = idx < pin.length
                const isActive = focused && idx === activeIndex
                return (
                  <div key={idx} className={`pin-box ${isActive ? 'is-active' : ''}`}>
                    {filled && <span className="pin-box-dot" />}
                  </div>
                )
              })}
            </div>

            <input
              ref={inputRef}
              id={inputId}
              className="pin-native-input"
              inputMode="numeric"
              type="password"
              autoComplete="off"
              maxLength={6}
              value={pin}
              autoFocus
              aria-label="Enter 4 to 6 digit PIN"
              onFocus={() => setFocused(true)}
              onBlur={() => setFocused(false)}
              onChange={(e) => {
                setPin(sanitizeDigits(e.target.value))
                if (error) setError('')
              }}
            />
          </div>

          {error && (
            <p className="pin-error" role="alert">
              {error}
            </p>
          )}

          <div className="pin-actions">
            <button type="submit" className="pin-primary-btn" disabled={busy}>
              {busy ? 'Opening…' : mode === 'unlock' ? 'Open' : 'Continue'}
            </button>
            {onCancel && (
              <button type="button" className="pin-back-btn" onClick={onCancel}>
                Back
              </button>
            )}
          </div>
        </form>
      </section>
    </main>
  )
}
