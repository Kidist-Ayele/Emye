'use client'

import { useEffect, useMemo, useState } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { Offline } from '@/services/api'
import { supportService } from '@/services/support.service'
import type { CounsellorProfile, Session } from '@/types/support.types'
import type { FaithPath, Lang } from '@/types/user.types'
import { PageContainer } from '@/components/layout'
import { AlertBanner, Badge, Button, Card, Icon, LinkButton, Tabs } from '@/components/ui'

const LANG_FILTERS: { id: 'all' | Lang; label: string }[] = [
  { id: 'all', label: 'All languages' },
  { id: 'am', label: 'አማርኛ' },
  { id: 'om', label: 'Afaan Oromoo' },
  { id: 'ti', label: 'ትግርኛ' },
  { id: 'en', label: 'English' },
]

export function SupportDirectory() {
  const router = useRouter()
  const { profile } = useProfile()
  const online = useOnlineStatus()
  const directory = supportService.getDirectory()

  const [tab, setTab] = useState<'all' | 'therapist' | 'religious'>('therapist')
  const [langFilter, setLangFilter] = useState<'all' | Lang>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [mySessions, setMySessions] = useState<Session[]>([])

  useEffect(() => {
    if (!online) return
    supportService
      .listMySessions()
      .then((list) => setMySessions(list.filter((s) => s.status !== 'closed').slice(0, 3)))
      .catch(() => undefined)
  }, [online])

  const filtered = useMemo(() => {
    return directory.filter((c) => {
      if (tab !== 'all' && c.category !== tab) return false
      if (langFilter !== 'all' && !c.languages.includes(langFilter)) return false
      return true
    })
  }, [directory, tab, langFilter])

  async function quickStart(counsellor: CounsellorProfile, mode: 'chat' | 'audio') {
    setError('')
    setBusy(true)
    try {
      const faithPath: FaithPath =
        counsellor.category === 'religious'
          ? counsellor.faithPath ?? 'orthodox'
          : profile.faithPath ?? 'neutral'
      const session = await supportService.createSession({
        counsellorType: counsellor.category,
        faithPath,
        mode,
      })
      router.push(`${ROUTES.SUPPORT_SESSION}?id=${encodeURIComponent(session.id)}`)
    } catch (e) {
      setError(
        e instanceof Offline
          ? 'You need an internet connection to start a live session.'
          : e instanceof Error
            ? e.message
            : 'Could not start session.',
      )
    } finally {
      setBusy(false)
    }
  }

  return (
    <PageContainer
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow="Real human professionals · Requires internet"
      statusLabel={!online ? 'Offline' : 'Live chat & audio'}
      title="Talk to someone you can trust"
      subtitle="Connect anonymously with verified counsellors or separately labeled religious support via text chat or audio call. No real name needed."
      listenText="Professional support directory. Choose a verified counsellor or religious support leader, inspect their profile, or start chat or audio."
    >
      {!online && (
        <AlertBanner tone="warning" title="You need an internet connection to talk to someone live">
          Live chat and audio sessions require an internet connection. Offline emergency contacts are available on the{' '}
          <a href={ROUTES.SAFETY} style={{ fontWeight: 700, textDecoration: 'underline' }}>
            Safety &amp; urgent support
          </a>{' '}
          screen.
        </AlertBanner>
      )}

      {mySessions.length > 0 && (
        <Card soft className="stack-sm">
          <strong>Your active or waiting sessions</strong>
          <div className="row">
            {mySessions.map((s) => (
              <LinkButton
                key={s.id}
                href={`${ROUTES.SUPPORT_SESSION}?id=${encodeURIComponent(s.id)}`}
                variant="secondary"
                size="sm"
              >
                Resume {s.mode} ({s.status}) · {s.nickname}
              </LinkButton>
            ))}
          </div>
        </Card>
      )}

      <div className="stack">
        <Tabs
          label="Support provider type"
          value={tab}
          onChange={setTab}
          options={[
            { id: 'therapist', label: 'Verified counsellors' },
            { id: 'religious', label: 'Religious support' },
            { id: 'all', label: 'All providers' },
          ]}
        />

        <div className="row" role="group" aria-label="Filter by language" style={{ gap: '0.5rem' }}>
          {LANG_FILTERS.map((l) => (
            <Button
              key={l.id}
              size="sm"
              variant={langFilter === l.id ? 'soft' : 'secondary'}
              onClick={() => setLangFilter(l.id)}
            >
              {l.label}
            </Button>
          ))}
        </div>
      </div>

      <AlertBanner tone="privacy" title="Confidentiality & choice">
        Licensed counsellors follow clinical confidentiality. Religious support providers offer spiritual care separately and are clearly labeled. Live sessions always connect to real people—never AI.
      </AlertBanner>

      {error && <AlertBanner tone="danger">{error}</AlertBanner>}

      <div className="grid-3">
        {filtered.map((c) => (
          <Card key={c.id} className="stack">
            <div className="row-between" style={{ gap: '0.5rem' }}>
              <Badge tone="primary">
                <Icon name="verified" size={14} />
                <span>{c.category === 'therapist' ? 'Verified' : 'Spiritual'}</span>
              </Badge>
              <span className="muted" style={{ fontSize: '0.75rem' }}>
                {c.roleLabel}
              </span>
            </div>

            <div className="stack-sm" style={{ gap: 4 }}>
              <h2 style={{ margin: 0, fontSize: '1.15rem' }}>{c.name}</h2>
              <p className="muted" style={{ fontSize: '0.875rem', margin: 0 }}>
                <strong>Languages:</strong> {c.languageLabels}
              </p>
              <p className="muted" style={{ fontSize: '0.875rem', margin: 0 }}>
                <strong>Focus:</strong> {c.focus}
              </p>
              <p style={{ fontSize: '0.8125rem', fontWeight: 700, color: 'var(--primary)', margin: 0 }}>
                {c.availability}
              </p>
            </div>

            <div className="row" style={{ gap: '0.5rem', marginTop: 'auto' }}>
              <LinkButton href={`${ROUTES.SUPPORT}/${c.id}`} variant="secondary" size="sm">
                <Icon name="calendar" size={15} />
                <span>Profile &amp; book</span>
              </LinkButton>
              <Button size="sm" disabled={busy || !online} onClick={() => quickStart(c, 'chat')}>
                <Icon name="chat" size={15} />
                <span>Chat</span>
              </Button>
              <Button size="sm" variant="soft" disabled={busy || !online} onClick={() => quickStart(c, 'audio')}>
                <Icon name="phone" size={15} />
                <span>Audio</span>
              </Button>
            </div>
          </Card>
        ))}
      </div>
    </PageContainer>
  )
}
