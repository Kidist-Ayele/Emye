'use client'

import Link from 'next/link'
import { useEffect, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { formatShortDate, truncateLine } from '@/lib/utils'
import { journalService } from '@/services/journal.service'
import type { JournalEntry } from '@/types/journal.types'
import { Loader } from '@/components/ui'
import './JournalWorkspace.css'

function LockSmallIcon() {
  return (
    <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function PencilIcon({ size = 16 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20h9" />
      <path d="M16.5 3.5a2.1 2.1 0 0 1 3 3L7 19l-4 1 1-4Z" />
    </svg>
  )
}

function PlusIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.3" strokeLinecap="round" aria-hidden="true">
      <path d="M12 5v14M5 12h14" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

function SunriseBookIcon() {
  return (
    <svg width="26" height="26" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 5v2M6.2 7.2l1.4 1.4M17.8 7.2l-1.4 1.4M4 12h2M18 12h2" />
      <path d="M8.5 12a3.5 3.5 0 0 1 7 0" />
      <path d="M12 15.5c-2.3-1.3-4.8-1.6-7.5-1.2v5c2.7-.4 5.2-.1 7.5 1.2 2.3-1.3 4.8-1.6 7.5-1.2v-5c-2.7-.4-5.2-.1-7.5 1.2Z" />
    </svg>
  )
}

function ShieldLockIcon() {
  return (
    <svg width="30" height="30" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.8L12 2.5Z" fill="#123325" />
      <rect x="9" y="11" width="6" height="5" rx="1" fill="#ffffff" />
      <path d="M10.3 11V9.5a1.7 1.7 0 0 1 3.4 0V11" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function ChatDotsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.5C6.75 3.5 2.5 7.05 2.5 11.4c0 2.15 1.04 4.1 2.75 5.52L4.2 20.5l4.02-1.76c1.18.36 2.45.56 3.78.56 5.25 0 9.5-3.55 9.5-7.9S17.25 3.5 12 3.5Z" />
      <circle cx="8.5" cy="11.4" r="1.15" fill="#dfe4dd" />
      <circle cx="12" cy="11.4" r="1.15" fill="#dfe4dd" />
      <circle cx="15.5" cy="11.4" r="1.15" fill="#dfe4dd" />
    </svg>
  )
}

function LeafWatermark() {
  return (
    <svg width="88" height="88" viewBox="0 0 96 96" fill="currentColor" className="jw-leaf-watermark" aria-hidden="true">
      <path d="M78 86c-4-24-16-43-34-54 2 18 9 35 20 49-16-9-30-13-46-12 15 13 36 20 60 17Z" />
    </svg>
  )
}

function PeopleWatermark() {
  return (
    <svg width="74" height="68" viewBox="0 0 80 72" fill="currentColor" className="jw-people-watermark" aria-hidden="true">
      <circle cx="30" cy="22" r="9.5" />
      <path d="M12 64c0-11 8-19 18-19s18 8 18 19H12Z" />
      <circle cx="53" cy="26" r="8" />
      <path d="M40 64c1-9 7.5-15.5 15.5-15.5 8 0 14.5 6.5 14.5 15.5H40Z" />
    </svg>
  )
}

export function JournalWorkspace() {
  const [entries, setEntries] = useState<JournalEntry[]>([])
  const [loading, setLoading] = useState(true)

  useEffect(() => {
    let active = true
    journalService
      .list()
      .then((list) => {
        if (active) setEntries(list)
      })
      .finally(() => {
        if (active) setLoading(false)
      })
    return () => {
      active = false
    }
  }, [])

  return (
    <main id="main-content" className="sb-journal" aria-label="Private Journal">
      <section className="jw-hero" aria-label="Private Journal overview">
        <img
          src="/images/illustrations/journal-hero.jpg"
          alt=""
          aria-hidden="true"
          className="jw-hero-bg"
        />

        <div className="jw-hero-copy">
          <span className="jw-pin-pill">
            <LockSmallIcon />
            <span>PIN-protected • Saved only on this device</span>
          </span>
          <h1 className="jw-hero-title">Private Journal</h1>
          <p className="jw-hero-sub">
            Write freely or use a gentle prompt. Your entries are encrypted with your PIN and never leave this phone.
          </p>
        </div>
      </section>

      <div className="jw-body">
        <section aria-label="Your entries">
          <div className="jw-entries-head">
            <h2 className="jw-entries-heading">
              <PencilIcon size={18} />
              <span>Your entries</span>
            </h2>
            <Link href={ROUTES.JOURNAL_NEW} className="jw-new-btn">
              <PlusIcon />
              <span>New entry</span>
            </Link>
          </div>

          {loading ? (
            <Loader label="Loading your encrypted entries…" />
          ) : entries.length === 0 ? (
            <div className="jw-empty-card">
              <span className="jw-empty-badge">
                <SunriseBookIcon />
              </span>
              <div className="jw-empty-content">
                <h3 className="jw-empty-title">No entries yet</h3>
                <p className="jw-empty-desc">
                  Whenever you feel ready, this is a quiet space to put thoughts into words—only for you.
                </p>
                <Link href={ROUTES.JOURNAL_NEW} className="jw-first-btn">
                  <PencilIcon size={14} />
                  <span>Write your first entry</span>
                  <ArrowRightIcon />
                </Link>
              </div>
              <LeafWatermark />
            </div>
          ) : (
            <div className="jw-entry-list">
              {entries.map((entry) => (
                <Link
                  key={entry.id}
                  href={`${ROUTES.JOURNAL_ENTRY}?id=${encodeURIComponent(entry.id)}`}
                  className="jw-entry-card"
                  aria-label={`Open entry from ${formatShortDate(entry.updatedAt)}`}
                >
                  <div className="jw-entry-meta">
                    <span className="jw-entry-date">{formatShortDate(entry.updatedAt)}</span>
                    {entry.prompt && <span className="jw-entry-tag">Guided prompt</span>}
                  </div>
                  <strong className="jw-entry-preview">
                    {truncateLine(entry.text) || 'Untitled note'}
                  </strong>
                  {entry.prompt && (
                    <span className="jw-entry-prompt">Prompt: {entry.prompt}</span>
                  )}
                </Link>
              ))}
            </div>
          )}
        </section>

        <aside className="jw-aside" aria-label="Privacy guarantee and support">
          <div className="jw-privacy-card">
            <span className="jw-shield-icon">
              <ShieldLockIcon />
            </span>
            <div>
              <h3 className="jw-card-title">Your privacy guarantee</h3>
              <p className="jw-card-text">
                Journal entries are encrypted on your device using your PIN. They are never sent to any server and are
                never shared with counsellors or family.
              </p>
              <Link href={ROUTES.SETTINGS} className="jw-learn-link">
                <span>Learn more</span>
                <ArrowRightIcon />
              </Link>
            </div>
          </div>

          <div className="jw-support-card">
            <span className="jw-support-badge">
              <ChatDotsIcon />
            </span>
            <div>
              <h3 className="jw-card-title">Need someone to talk to?</h3>
              <p className="jw-card-text">
                You can keep everything here private, or reach a verified counsellor whenever you choose.
              </p>
              <Link href={ROUTES.SUPPORT} className="jw-support-btn">
                <span>Browse support directory</span>
                <ArrowRightIcon />
              </Link>
            </div>
            <PeopleWatermark />
          </div>
        </aside>
      </div>
    </main>
  )
}
