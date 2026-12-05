'use client'

import { useEffect, type ReactNode } from 'react'
import { usePathname } from 'next/navigation'
import { LockProvider } from '@/contexts/LockContext'
import { ProfileProvider, useProfile } from '@/contexts/LanguageContext'
import { speakText } from '@/hooks/useAudio'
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

export function AppProviders({ children }: { children: ReactNode }) {
  useEffect(() => {
    const unsubscribe = on('lesson.completed', ({ step }) => {
      console.debug('[gentle-guide] lesson completed, next step', step + 1)
    })

    if (typeof window !== 'undefined' && 'serviceWorker' in navigator) {
      if (process.env.NODE_ENV === 'production') {
        navigator.serviceWorker.register('/sw.js').catch(() => undefined)
      } else {
        navigator.serviceWorker
          .getRegistrations()
          .then((regs) => Promise.all(regs.map((r) => r.unregister())))
          .catch(() => undefined)
      }
    }

    return unsubscribe
  }, [])

  return (
    <LockProvider>
      <ProfileProvider>
        <VoiceRouteAnnouncer />
        {children}
      </ProfileProvider>
    </LockProvider>
  )
}
