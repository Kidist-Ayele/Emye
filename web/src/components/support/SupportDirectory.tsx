'use client'

import Link from 'next/link'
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
import { AlertBanner, Button, Card, Icon, LinkButton, Tabs } from '@/components/ui'
import './SupportDirectory.css'

const LANG_FILTERS: { id: 'all' | Lang; label: string }[] = [
  { id: 'all', label: 'All languages' },
  { id: 'am', label: 'አማርኛ' },
  { id: 'om', label: 'Afaan Oromoo' },
  { id: 'ti', label: 'ትግርኛ' },
  { id: 'en', label: 'English' },
]

function VerifiedSealIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" aria-hidden="true">
      <path
        fill="#174b38"
        d="M12 2.2l2.5 1.8 3-.4 1.1 2.9 2.7 1.5-.6 3 1.2 2.8-2 2.3.1 3.1-3 .7-1.7 2.5-3-.8-2.9.8-1.7-2.5-3-.7.1-3.1-2-2.3 1.2-2.8-.6-3 2.7-1.5 1.1-2.9 3 .4L12 2.2z"
      />
      <path
        d="M8.5 12.3l2.3 2.3 4.8-5"
        fill="none"
        stroke="#ffffff"
        strokeWidth="2.2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

function getInitials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('')
}

function ProviderCard({
  counsellor,
  busy,
  onStartChat,
  onStartCall,
  onStartVideo,
}: {
  counsellor: CounsellorProfile
  busy: boolean
  onStartChat: () => void
  onStartCall: () => void
  onStartVideo: () => void
}) {
  const [imgFailed, setImgFailed] = useState(false)
  const profileHref = `${ROUTES.SUPPORT}/${counsellor.id}`
  const isAvailableNow = Boolean(counsellor.availableNow)

  return (
    <article className="support-provider-card" aria-label={counsellor.name}>
      <div className="support-provider-top">
        <Link href={profileHref} className="support-provider-avatar-wrap" aria-label={`View ${counsellor.name} profile`}>
          {counsellor.avatar && !imgFailed ? (
            <img
              src={counsellor.avatar}
              alt={counsellor.name}
              className="support-provider-avatar"
              onError={() => setImgFailed(true)}
            />
          ) : (
            <span aria-hidden="true">{getInitials(counsellor.name)}</span>
          )}
        </Link>

        <div className="support-provider-info">
          <div className="support-provider-heading">
            <h2 className="support-provider-name">
              <Link href={profileHref} className="support-provider-name-link">
                {counsellor.name}
              </Link>
            </h2>
            {(counsellor.verified ?? true) && (
              <span className="support-provider-verified">
                <VerifiedSealIcon />
                <span>Verified</span>
              </span>
            )}
          </div>

          <p className="support-provider-role">{counsellor.roleLabel}</p>

          <div className="support-provider-meta">
            <p>Languages: {counsellor.languageLabels}</p>
            <p>Areas: {counsellor.areas}</p>
          </div>

          <div className={`support-provider-avail ${isAvailableNow ? 'is-now' : 'is-later'}`}>
            {isAvailableNow ? (
              <span className="support-avail-dot" aria-hidden="true" />
            ) : (
              <Icon name="clock" size={14} />
            )}
            <span>Available: {counsellor.availability}</span>
          </div>
        </div>
      </div>

      <div className="support-provider-actions">
        <button
          type="button"
          className="support-action-btn is-primary"
          disabled={busy}
          onClick={onStartChat}
        >
          <Icon name="chat" size={16} />
          <span>Chat</span>
        </button>

        <button
          type="button"
          className="support-action-btn is-secondary"
          disabled={busy}
          onClick={onStartCall}
        >
          <Icon name="phone" size={16} />
          <span>Call</span>
        </button>

        <button
          type="button"
          className="support-action-btn is-secondary"
          disabled={busy}
          onClick={onStartVideo}
        >
          <Icon name="video" size={16} />
          <span>Video</span>
        </button>
      </div>
    </article>
  )
}

export function SupportDirectory() {
  const router = useRouter()
  const { profile } = useProfile()
  const online = useOnlineStatus()
  const directory = supportService.getDirectory()

  const [tab, setTab] = useState<'all' | 'therapist' | 'religious'>('therapist')
  const [langFilter, setLangFilter] = useState<'all' | Lang>('all')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [videoNotice, setVideoNotice] = useState<CounsellorProfile | null>(null)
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
    setVideoNotice(null)
    if (!online) {
      setError('You need an internet connection to start a live session.')
      return
    }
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

      {videoNotice && (
        <AlertBanner tone="info" title={`Connecting with ${videoNotice.name}`}>
          Video sessions are not enabled yet to protect privacy and low-bandwidth connections. You can start an anonymous{' '}
          <strong>Chat</strong> or <strong>Call</strong>, or{' '}
          <Link href={`${ROUTES.SUPPORT}/${videoNotice.id}`} style={{ fontWeight: 700, textDecoration: 'underline' }}>
            view profile &amp; booking options
          </Link>
          .
        </AlertBanner>
      )}

      {filtered.length === 0 ? (
        <Card soft className="stack-sm">
          <strong>No providers match this language filter</strong>
          <p className="muted" style={{ margin: 0 }}>
            Try selecting &ldquo;All languages&rdquo; or switching to &ldquo;All providers&rdquo;.
          </p>
        </Card>
      ) : (
        <div className="support-provider-grid">
          {filtered.map((c) => (
            <ProviderCard
              key={c.id}
              counsellor={c}
              busy={busy}
              onStartChat={() => quickStart(c, 'chat')}
              onStartCall={() => quickStart(c, 'audio')}
              onStartVideo={() => {
                setError('')
                setVideoNotice(c)
              }}
            />
          ))}
        </div>
      )}
    </PageContainer>
  )
}
