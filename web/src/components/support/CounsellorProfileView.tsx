'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { useOnlineStatus } from '@/hooks/useOnlineStatus'
import { Offline } from '@/services/api'
import { supportService } from '@/services/support.service'
import type { FaithPath } from '@/types/user.types'
import { PageContainer } from '@/components/layout'
import { EmptyState } from '@/components/shared'
import { AlertBanner, Badge, Button, Card, Icon, LinkButton } from '@/components/ui'

export function CounsellorProfileView({ counsellorId }: { counsellorId: string }) {
  const router = useRouter()
  const { profile } = useProfile()
  const online = useOnlineStatus()
  const counsellor = supportService.getCounsellor(counsellorId)

  const [selectedSlot, setSelectedSlot] = useState(counsellor?.slots[0] ?? 'Join live queue now')
  const [selectedMode, setSelectedMode] = useState<'chat' | 'audio'>('chat')
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')

  if (!counsellor) {
    return (
      <PageContainer narrow backTo={ROUTES.SUPPORT} backLabel="Support directory" title="Profile not found">
        <EmptyState
          title="Counsellor profile unavailable"
          description="Choose a provider from the directory to view availability and start a private session."
          action={<LinkButton href={ROUTES.SUPPORT}>Return to directory</LinkButton>}
        />
      </PageContainer>
    )
  }

  async function bookSession() {
    if (!counsellor) return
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
        mode: selectedMode,
        nickname: profile.nickname,
      })
      router.push(`${ROUTES.SUPPORT_SESSION}?id=${encodeURIComponent(session.id)}`)
    } catch (e) {
      setError(
        e instanceof Offline
          ? 'An internet connection is needed to start a live session.'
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
      narrow
      backTo={ROUTES.SUPPORT}
      backLabel="Support directory"
      eyebrow={counsellor.roleLabel}
      statusLabel={online ? 'Available online' : 'Offline'}
      title={counsellor.name}
      subtitle={counsellor.focus}
    >
      <Card className="stack">
        <div className="row">
          <Badge tone="primary">
            <Icon name="verified" size={14} />
            <span>{counsellor.category === 'therapist' ? 'Verified counsellor' : 'Spiritual support'}</span>
          </Badge>
          <Badge>{counsellor.languageLabels}</Badge>
        </div>

        <p className="muted" style={{ margin: 0 }}>
          {counsellor.confidentiality}
        </p>

        <div className="stack-sm">
          <strong style={{ fontSize: '0.875rem' }}>1. Choose contact method (chat or audio)</strong>
          <div className="row">
            <Button
              size="sm"
              variant={selectedMode === 'chat' ? 'primary' : 'secondary'}
              onClick={() => setSelectedMode('chat')}
            >
              <Icon name="chat" size={15} />
              <span>Private text chat</span>
            </Button>
            <Button
              size="sm"
              variant={selectedMode === 'audio' ? 'primary' : 'secondary'}
              onClick={() => setSelectedMode('audio')}
            >
              <Icon name="phone" size={15} />
              <span>Audio call</span>
            </Button>
          </div>
        </div>

        <div className="stack-sm">
          <strong style={{ fontSize: '0.875rem' }}>2. Choose timing ({counsellor.availability})</strong>
          <div className="row">
            {counsellor.slots.map((slot) => (
              <Button
                key={slot}
                size="sm"
                variant={selectedSlot === slot ? 'soft' : 'secondary'}
                onClick={() => setSelectedSlot(slot)}
              >
                {slot}
              </Button>
            ))}
          </div>
        </div>

        {error && <AlertBanner tone="danger">{error}</AlertBanner>}

        <AlertBanner tone="privacy" title="Chat identity">
          {profile.nickname
            ? `You will appear in chat as ${profile.nickname}. Your email and real identity are never shared with counsellors.`
            : 'You will receive a random nickname (such as Olive-A1B). Your real name or phone number is never required.'}
        </AlertBanner>

        <Button block disabled={busy || !online} onClick={bookSession}>
          {busy ? 'Connecting…' : `Start ${selectedMode} (${selectedSlot})`}
        </Button>
      </Card>
    </PageContainer>
  )
}
