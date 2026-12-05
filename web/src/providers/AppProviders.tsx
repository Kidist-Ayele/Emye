'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { LockProvider } from '@/contexts/LockContext'
import { ProfileProvider, useProfile } from '@/contexts/LanguageContext'
import { speakText } from '@/hooks/useAudio'
import { applyDisplay, resolveDisplay } from '@/lib/display-preferences'
import { on } from '@/lib/events'

function VoiceRouteAnnouncer() {
  const pathname = usePathname()
  const { profile } = useProfile()

  useEffect(() => {
    if (!profile.voice) return
    const timer = window.setTimeout(() => {
      const h1 = document.querySelector('main h1')?.textContent?.trim()
      if (h1) speakText(h1, profile.language)
    }, 120)
    return () => window.clearTimeout(timer)
  }, [pathname, profile.voice, profile.language])

  return null
}

/** Applies saved display preferences while unlocked; resets to defaults when locked (decoy stays neutral). */
function DisplayPreferencesApplier() {
  const { profile, ready } = useProfile()
  const d = resolveDisplay(ready ? profile.display : undefined)

  useEffect(() => {
    applyDisplay(d)
  }, [d.textSize, d.contrast, d.motion, d.underlineLinks]) // eslint-disable-line react-hooks/exhaustive-deps

  return null
}

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    const unsubscribe = on('lesson.completed', ({ step }) => {
      console.debug('[gentle-guide] lesson completed, next step', step + 1)
    })

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      navigator.serviceWorker.register('/sw.js').catch(() => undefined)
    }

    return unsubscribe
  }, [])

  return (
    <LockProvider>
      <ProfileProvider>
        <VoiceRouteAnnouncer />
        <DisplayPreferencesApplier />
        {children}
      </ProfileProvider>
    </LockProvider>
  )
}
