'use client'

import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { useLock } from '@/contexts/LockContext'

export function RequireUnlocked({ children }: { children: ReactNode }) {
  const { status } = useLock()
  const router = useRouter()

  useEffect(() => {
    if (status === 'new' || status === 'locked') {
      router.replace(ROUTES.GATE)
    }
  }, [status, router])

  if (status !== 'unlocked') return null
  return <>{children}</>
}

export function RequireOnboarded({ children }: { children: ReactNode }) {
  const { profile, ready } = useProfile()
  const router = useRouter()

  useEffect(() => {
    if (ready && !profile.onboarded) {
      router.replace(ROUTES.ONBOARDING.LANGUAGE)
    }
  }, [ready, profile.onboarded, router])

  if (!ready || !profile.onboarded) return null
  return <>{children}</>
}
