'use client'

import { useCallback } from 'react'
import { useProfile } from './LanguageContext'

export function useAccessibility() {
  const { profile, update } = useProfile()

  const toggleVoice = useCallback(async () => {
    await update({ voice: !profile.voice })
  }, [profile.voice, update])

  const setVoice = useCallback(
    async (voice: boolean) => {
      await update({ voice })
    },
    [update],
  )

  return {
    voiceEnabled: profile.voice,
    toggleVoice,
    setVoice,
  }
}
