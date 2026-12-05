'use client'

import { useCallback, useState } from 'react'

type SpeechRecLike = {
  continuous: boolean
  interimResults: boolean
  lang: string
  onresult: ((ev: { results?: ArrayLike<ArrayLike<{ transcript: string }>> }) => void) | null
  onerror: (() => void) | null
  onend: (() => void) | null
  start: () => void
}

export function useSpeech() {
  const [listening, setListening] = useState(false)
  const [error, setError] = useState('')

  const startDictation = useCallback((onTranscript: (text: string) => void, lang = 'en-US') => {
    if (typeof window === 'undefined') return
    const SpeechRec =
      (window as unknown as { SpeechRecognition?: new () => SpeechRecLike }).SpeechRecognition ||
      (window as unknown as { webkitSpeechRecognition?: new () => SpeechRecLike }).webkitSpeechRecognition

    if (!SpeechRec) {
      setError('Voice dictation is not supported in this browser. You can type or use your keyboard microphone.')
      return
    }

    setError('')
    const rec = new SpeechRec()
    rec.continuous = false
    rec.interimResults = false
    rec.lang = lang
    setListening(true)
    rec.onresult = (ev) => {
      const spoken = ev.results?.[0]?.[0]?.transcript ?? ''
      if (spoken) onTranscript(spoken)
    }
    rec.onerror = () => {
      setError('Voice dictation needs an active internet connection on most devices.')
      setListening(false)
    }
    rec.onend = () => setListening(false)
    rec.start()
  }, [])

  return { listening, error, startDictation }
}
