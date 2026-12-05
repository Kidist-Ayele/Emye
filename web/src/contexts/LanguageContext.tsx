'use client'

import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState, type ReactNode } from 'react'
import { idbGet, idbSet } from '@/lib/idb'
import { translate, type TranslationKey } from '@/lib/i18n'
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

const UI_LANG_KEY = 'ui:language'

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
  const preUnlockLang = useRef<Lang | null>(null)

  useEffect(() => {
    let active = true
    if (status !== 'unlocked') {
      idbGet<Lang>(UI_LANG_KEY).then((savedLang) => {
        if (!active) return
        const lang = preUnlockLang.current ?? savedLang ?? DEFAULT_PROFILE.language
        preUnlockLang.current = lang
        setProfile({ ...DEFAULT_PROFILE, language: lang })
        setReady(false)
      })
      return () => {
        active = false
      }
    }

    Promise.all([secureGet<UserProfile>('profile'), idbGet<Lang>(UI_LANG_KEY)]).then(([p, savedLang]) => {
      if (!active) return
      const preferredLang = p?.language ?? preUnlockLang.current ?? savedLang ?? DEFAULT_PROFILE.language
      const merged: UserProfile = { ...DEFAULT_PROFILE, ...p, language: preferredLang }
      setProfile(merged)
      setReady(true)
      if (!p?.language && preferredLang !== DEFAULT_PROFILE.language) {
        void secureSet('profile', merged).catch(() => {})
      }
    })

    return () => {
      active = false
    }
  }, [status])

  useEffect(() => {
    if (typeof document !== 'undefined') {
      document.documentElement.lang = profile.language
    }
  }, [profile.language])

  const current = useRef(profile)
  current.current = profile

  const update = useCallback(
    async (patch: Partial<UserProfile>) => {
      const next = { ...current.current, ...patch }
      current.current = next
      setProfile(next)
      if (patch.language) {
        preUnlockLang.current = patch.language
        await idbSet(UI_LANG_KEY, patch.language)
      }
      if (status === 'unlocked') {
        await secureSet('profile', next)
      }
    },
    [status],
  )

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

export function useTranslation() {
  const { language, setLanguage } = useProfile()
  const t = useCallback(
    (key: TranslationKey, vars?: Record<string, string | number>) => translate(language, key, vars),
    [language],
  )
  return { t, language, setLanguage }
}
