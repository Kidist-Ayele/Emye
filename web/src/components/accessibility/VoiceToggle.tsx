'use client'

import { useAccessibility } from '@/contexts/AccessibilityContext'
import { useLanguage } from '@/contexts/LanguageContext'
import { speakText } from '@/hooks/useAudio'
import { Button } from '@/components/ui'

export function VoiceToggle() {
  const { voiceEnabled, toggleVoice } = useAccessibility()
  const { language } = useLanguage()

  return (
    <Button
      variant="secondary"
      block
      aria-pressed={voiceEnabled}
      onClick={async () => {
        await toggleVoice()
        if (!voiceEnabled) speakText('Voice mode is on', language)
      }}
    >
      Voice mode: {voiceEnabled ? 'on' : 'off'}
    </Button>
  )
}
