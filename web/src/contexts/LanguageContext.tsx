'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { secureGet, secureSet } from '@/lib/secure-storage'
import type { Lang, UserProfile } from '@/types/user.types'
import { useLock } from './LockContext'

const DEFAULT_PROFILE: UserProfile = {
  language: 'en',
  emailNotifications: true,
  voice: false,
  reminders: true,
  onboarded: false,
}

type ProfileApi = {
  profile: UserProfile
  ready: boolean
  update: (patch: Partial<UserProfile>) => Promise<void>
  language: Lang
  setLanguage: (lang: Lang) => Promise<void>
}

const ProfileContext = createContext<ProfileApi | null>(null)

export function ProfileProvider({ children }: { children: ReactNode }) {
  const { status } = useLock()
  const [profile, setProfile] = useState<UserProfile>(DEFAULT_PROFILE)
  const [ready, setReady] = useState(false)

  useEffect(() => {
    if (status !== 'unlocked') {
      setProfile(DEFAULT_PROFILE)
      setReady(false)
      return
    }
    secureGet<UserProfile>('profile').then((p) => {
      setProfile({ ...DEFAULT_PROFILE, ...p })
      setReady(true)
    })
  }, [status])

  const current = useRef(profile)
  current.current = profile

  const update = useCallback(async (patch: Partial<UserProfile>) => {
    const next = { ...current.current, ...patch }
    current.current = next
    setProfile(next)
    await secureSet('profile', next)
  }, [])

  const setLanguage = useCallback(
    async (language: Lang) => {
      await update({ language })
    },
    [update],
  )

  const value = useMemo(
    () => ({ profile, ready, update, language: profile.language, setLanguage }),
    [profile, ready, update, setLanguage],
  )

  return <ProfileContext.Provider value={value}>{children}</ProfileContext.Provider>
}

export function useProfile(): ProfileApi {
  const ctx = useContext(ProfileContext)
  if (!ctx) throw new Error('useProfile must be used inside ProfileProvider')
  return ctx
}

export function useLanguage() {
  const { language, setLanguage } = useProfile()
  return { language, setLanguage }
}
