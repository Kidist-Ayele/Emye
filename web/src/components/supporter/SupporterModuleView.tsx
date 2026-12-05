'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { useLanguage } from '@/contexts/LanguageContext'
import { speakText, stopSpeaking } from '@/hooks/useAudio'
import { useSupporterProgress } from '@/hooks/useSupporterProgress'
import { supporterService } from '@/services/supporter.service'
import type { SupporterModule } from '@/types/supporter.types'
import { AlertBanner, Icon } from '@/components/ui'
import './Supporter.css'

function moduleAsText(m: SupporterModule): string {
  return [
    m.title,
    m.intro,
    ...m.sections.flatMap((s) => [s.heading, s.body, ...(s.points ?? [])]),
    'Try saying:',
    ...m.trySaying,
    'Key takeaway:',
    m.takeaway,
  ].join('. ')
}

export function SupporterModuleView({ moduleId }: { moduleId: string }) {
  const modules = supporterService.getModules()
  const index = modules.findIndex((m) => m.id === moduleId)
  const mod = modules[index]
  const { language } = useLanguage()
  const { progress, status, saveError, setRead, markVisited } = useSupporterProgress()
  const [speaking, setSpeaking] = useState(false)
  const [notice, setNotice] = useState<string | null>(null)

  useEffect(() => {
    if (mod && status === 'ready') void markVisited(mod.id)
  }, [mod, status, markVisited])

  useEffect(() => () => stopSpeaking(), [])

  // speakText() has no end callback; reset the button when the browser finishes speaking.
  useEffect(() => {
    if (!speaking || typeof window === 'undefined' || !('speechSynthesis' in window)) return
    const t = window.setInterval(() => {
      if (!window.speechSynthesis.speaking) setSpeaking(false)
    }, 500)
    return () => window.clearInterval(t)
  }, [speaking])

  if (!mod) {
    return (
      <main id="main-content" className="ui-page sg-page" aria-labelledby="sg-missing">
        <h1 id="sg-missing">Module not found</h1>
        <Link href={ROUTES.SUPPORTER} className="ui-link">
          <Icon name="arrow-back" size={14} /> Back to the supporter guide
        </Link>
      </main>
    )
  }

  const isRead = progress.readModuleIds.includes(mod.id)
  const prev = modules[index - 1]
  const next = modules[index + 1]

  function toggleListen() {
    if (speaking) {
      stopSpeaking()
      setSpeaking(false)
      return
    }
    speakText(moduleAsText(mod), language)
    setSpeaking(true)
  }

  async function toggleRead() {
    const ok = await setRead(mod.id, !isRead)
    if (ok) setNotice(isRead ? 'Marked as not read.' : next ? 'Marked as read. On to the next module when you are ready.' : 'Marked as read. You have finished the last module.')
  }

  return (
    <main id="main-content" className="ui-page sg-page sg-reader" aria-labelledby="sg-module-title">
      <nav aria-label="Breadcrumb">
        <Link href={ROUTES.SUPPORTER} className="ui-link">
          <Icon name="arrow-back" size={15} /> Supporter guide
        </Link>
      </nav>

      <header className="sg-reader-head">
        <p className="ui-eyebrow">
          Module {mod.order} of {modules.length}
        </p>
        <h1 id="sg-module-title" tabIndex={-1}>
          {mod.title}
        </h1>
        <div className="ui-meta-row">
          <span>
            <Icon name="clock" size={14} /> {mod.minutes} min read
          </span>
          {isRead && (
            <span className="sg-read-tag">
              <Icon name="check" size={13} /> Read
            </span>
          )}
        </div>
        <p className="ui-lede">{mod.intro}</p>
        <div className="sg-reader-actions">
          <button type="button" className="ui-pill-btn ui-pill-btn--outline" onClick={toggleListen} aria-pressed={speaking}>
            <Icon name={speaking ? 'stop' : 'volume'} size={16} /> {speaking ? 'Stop reading' : 'Listen to this module'}
          </button>
        </div>
      </header>

      <div className="sg-reader-body">
        {mod.sections.map((s, i) => (
          <section key={s.heading} className="sg-reader-section" aria-labelledby={`sec-${mod.id}-${i}`}>
            <h2 id={`sec-${mod.id}-${i}`}>{s.heading}</h2>
            <p>{s.body}</p>
            {s.points && (
              <ul>
                {s.points.map((p) => (
                  <li key={p}>{p}</li>
                ))}
              </ul>
            )}
          </section>
        ))}

        <div className="sg-phrases">
          <div className="sg-phrase-card sg-phrase-card--try">
            <h2>
              <Icon name="chat" size={17} /> Try saying
            </h2>
            <ul>
              {mod.trySaying.map((p) => (
                <li key={p}>“{p}”</li>
              ))}
            </ul>
          </div>
          <div className="sg-phrase-card sg-phrase-card--avoid">
            <h2>
              <Icon name="close" size={17} /> Avoid saying
            </h2>
            <ul>
              {mod.avoidSaying.map((p) => (
                <li key={p}>“{p}”</li>
              ))}
            </ul>
          </div>
        </div>

        <aside className="sg-takeaway" aria-label="Key takeaway">
          <Icon name="leaf" size={22} />
          <p>{mod.takeaway}</p>
        </aside>
      </div>

      {saveError && (
        <AlertBanner tone="danger" title="Not saved">
          Your reading progress couldn&apos;t be saved on this phone. Please try again.
        </AlertBanner>
      )}
      <div role="status" aria-live="polite" className={notice ? 'sg-notice' : 'visually-hidden'}>
        {notice && (
          <>
            <Icon name="check" size={16} />
            <span>{notice}</span>
          </>
        )}
      </div>

      <footer className="sg-reader-foot">
        <button
          type="button"
          className={`ui-pill-btn ${isRead ? 'ui-pill-btn--outline' : ''}`}
          onClick={toggleRead}
          aria-pressed={isRead}
          disabled={status !== 'ready'}
        >
          <Icon name="check" size={15} /> {isRead ? 'Read · undo' : 'Mark as read'}
        </button>
        <nav className="sg-pager" aria-label="Modules">
          {prev ? (
            <Link href={`${ROUTES.SUPPORTER}/${prev.id}`} className="sg-pager-link">
              <span className="sg-pager-dir">
                <Icon name="arrow-back" size={14} /> Previous
              </span>
              <span className="sg-pager-title">{prev.title}</span>
            </Link>
          ) : (
            <span />
          )}
          {next ? (
            <Link href={`${ROUTES.SUPPORTER}/${next.id}`} className="sg-pager-link sg-pager-link--next">
              <span className="sg-pager-dir">
                Next <Icon name="arrow-right" size={14} />
              </span>
              <span className="sg-pager-title">{next.title}</span>
            </Link>
          ) : (
            <Link href={ROUTES.SUPPORTER} className="sg-pager-link sg-pager-link--next">
              <span className="sg-pager-dir">
                Done <Icon name="arrow-right" size={14} />
              </span>
              <span className="sg-pager-title">Back to the guide</span>
            </Link>
          )}
        </nav>
      </footer>
    </main>
  )
}
