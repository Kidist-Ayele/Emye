'use client'

import { useCallback, useState } from 'react'
import { getTtsLang } from '@/constants/languages'
import type { Lang } from '@/types/user.types'

export function speakText(text: string, lang: Lang | string = 'en-US', rate = 0.95) {
  if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
  window.speechSynthesis.cancel()
  const utterance = new SpeechSynthesisUtterance(text)
  utterance.lang = lang.length === 2 ? getTtsLang(lang as Lang) : lang
  utterance.rate = rate
  window.speechSynthesis.speak(utterance)
}

export function stopSpeaking() {
  if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
    window.speechSynthesis.cancel()
  }
}

export function useAudio(language: Lang = 'en') {
  const [playing, setPlaying] = useState(false)
  const [rate, setRate] = useState<1 | 1.2>(1)

  const play = useCallback(
    (text: string) => {
      if (typeof window === 'undefined' || !('speechSynthesis' in window)) return
      window.speechSynthesis.cancel()
      const utter = new SpeechSynthesisUtterance(text)
      utter.lang = getTtsLang(language)
      utter.rate = rate
      utter.onend = () => setPlaying(false)
      utter.onerror = () => setPlaying(false)
      setPlaying(true)
      window.speechSynthesis.speak(utter)
    },
    [language, rate],
  )

  const stop = useCallback(() => {
    stopSpeaking()
    setPlaying(false)
  }, [])

  const cycleRate = useCallback(() => {
    setRate((prev) => (prev === 1 ? 1.2 : 1))
    stop()
  }, [stop])

  return { playing, rate, play, stop, cycleRate }
}
