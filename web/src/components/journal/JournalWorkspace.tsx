'use client'

import { useEffect, useState } from 'react'
import { ROUTES } from '@/constants/routes'
import { formatShortDate, truncateLine } from '@/lib/utils'
import { journalService } from '@/services/journal.service'
import type { JournalEntry } from '@/types/journal.types'
import { PageContainer } from '@/components/layout'
import { EmptyState } from '@/components/shared'
import { AlertBanner, Badge, Card, Icon, LinkButton, Loader } from '@/components/ui'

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
    <PageContainer
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow="PIN-protected · Saved only on this device"
      statusLabel="Works offline"
      title="Private journal"
      subtitle="Write freely or use a gentle prompt. Your entries are encrypted with your PIN and never leave this phone."
      listenText="Private journal. Your entries are PIN protected, stored only on this device, and work offline. Tap New entry to write."
    >
      <div className="split-8-4">
        <section className="stack" aria-label="Journal entries">
          <div className="row-between">
            <h2 style={{ margin: 0 }}>Your entries</h2>
            <LinkButton href={ROUTES.JOURNAL_NEW}>
              <Icon name="journal" size={18} />
              <span>New entry</span>
            </LinkButton>
          </div>

          {loading ? (
            <Loader label="Loading your encrypted entries…" />
          ) : entries.length === 0 ? (
            <EmptyState
              title="No entries yet"
              description="Whenever you feel ready, this is a quiet space to put thoughts into words—only for you."
              action={<LinkButton href={ROUTES.JOURNAL_NEW}>Write your first entry</LinkButton>}
            />
          ) : (
            <div className="stack">
              {entries.map((entry) => (
                <Card
                  key={entry.id}
                  to={`${ROUTES.JOURNAL_ENTRY}?id=${encodeURIComponent(entry.id)}`}
                  label={`Open entry from ${formatShortDate(entry.updatedAt)}`}
                >
                  <div className="row-between" style={{ marginBottom: 6 }}>
                    <span className="muted mono" style={{ fontSize: '0.8125rem' }}>
                      {formatShortDate(entry.updatedAt)}
                    </span>
                    {entry.prompt && <Badge tone="primary">Guided prompt</Badge>}
                  </div>
                  <strong style={{ display: 'block', marginBottom: 4 }}>
                    {truncateLine(entry.text) || 'Untitled note'}
                  </strong>
                  {entry.prompt && (
                    <span className="muted" style={{ fontSize: '0.8125rem' }}>
                      Prompt: {entry.prompt}
                    </span>
                  )}
                </Card>
              ))}
            </div>
          )}
        </section>

        <aside className="stack">
          <AlertBanner tone="privacy" title="Your privacy guarantee">
            Journal entries are encrypted on your device using your PIN. They are never sent to any server and are never shared with counsellors or family.
          </AlertBanner>

          <Card soft className="stack-sm">
            <strong>Need someone to talk to?</strong>
            <p className="muted" style={{ fontSize: '0.875rem' }}>
              You can keep everything here private, or reach a verified counsellor whenever you choose.
            </p>
            <LinkButton href={ROUTES.SUPPORT} variant="secondary" size="sm">
              Browse support directory
            </LinkButton>
          </Card>
        </aside>
      </div>
    </PageContainer>
  )
}
