'use client'

import { ROUTES } from '@/constants/routes'
import { useLock } from '@/contexts/LockContext'
import { stopSpeaking } from '@/hooks/useAudio'
import { Icon } from '@/components/ui/Icon'

export function QuickExit() {
  const { lock } = useLock()

  function handleQuickExit() {
    stopSpeaking()
    lock()
    window.location.replace(ROUTES.GATE)
  }

  return (
    <button
      type="button"
      className="quick-exit-btn"
      onClick={handleQuickExit}
      aria-label="Quick exit to disguised notes screen"
    >
      <Icon name="close" size={16} />
      <span>Quick exit</span>
    </button>
  )
}
