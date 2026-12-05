'use client'

import { useLanguage } from '@/contexts/LanguageContext'
import { useAudio } from '@/hooks/useAudio'
import { Button } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

/**
 * Accessible Audio Player / Audio-Guided Welcome card for blind users and non-readers.
 */
export function AudioPlayer({
  title = 'Audio guide (optional)',
  description = 'Listen to spoken instructions for this page. Voice guide supports English & አማርኛ (where device voices are available); text remains accessible in all languages.',
  textToRead,
}: {
  title?: string
  description?: string
  textToRead: string
}) {
  const { language } = useLanguage()
  const { playing, rate, play, stop, cycleRate } = useAudio(language)

  return (
    <section
      aria-label={title}
      className="card soft row-between"
      style={{ padding: '1rem 1.25rem', gap: '1rem' }}
    >
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: '0.75rem', flex: '1 1 240px' }}>
        <span style={{ color: 'var(--primary)', marginTop: 2, flexShrink: 0 }}>
          <Icon name="volume" size={22} />
        </span>
        <div className="stack-sm" style={{ gap: '0.25rem' }}>
          <strong style={{ fontSize: '0.9375rem' }}>{title}</strong>
          <span className="muted" style={{ fontSize: '0.8125rem' }}>
            {description}
          </span>
        </div>
      </div>

      <div className="row" style={{ gap: '0.5rem', flexShrink: 0 }}>
        <Button
          size="sm"
          onClick={() => (playing ? stop() : play(textToRead))}
          aria-pressed={playing}
          aria-label={playing ? 'Stop audio guide' : 'Play audio guide'}
        >
          <Icon name={playing ? 'stop' : 'play'} size={16} />
          <span>{playing ? 'Stop' : 'Play'}</span>
        </Button>
        <Button
          variant="secondary"
          size="sm"
          onClick={cycleRate}
          aria-label={`Playback speed ${rate.toFixed(1)}x`}
          className="mono"
        >
          {rate.toFixed(1)}x
        </Button>
      </div>
    </section>
  )
}

export const AudioWelcomeCard = AudioPlayer
