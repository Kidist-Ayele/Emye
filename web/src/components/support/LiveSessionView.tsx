'use client'

import { useEffect, useRef, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { Offline } from '@/services/api'
import { supportService } from '@/services/support.service'
import type { Message, Session } from '@/types/support.types'
import { PageContainer } from '@/components/layout'
import { EmptyState } from '@/components/shared'
import { AlertBanner, Badge, Button, Card, Icon, Input, LinkButton } from '@/components/ui'

export function LiveSessionView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const { profile } = useProfile()
  const sessionId = searchParams.get('id')

  const [session, setSession] = useState<Session | null>(null)
  const [messages, setMessages] = useState<Message[]>([])
  const [draft, setDraft] = useState('')
  const [offline, setOffline] = useState(false)
  const [sending, setSending] = useState(false)
  const [error, setError] = useState('')
  const endRef = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (!sessionId) return
    let stopEvents: (() => void) | undefined
    let active = true

    async function load() {
      try {
        const [s, msgs] = await Promise.all([
          supportService.getSession(sessionId!),
          supportService.getMessages(sessionId!),
        ])
        if (!active) return
        setSession(s)
        setMessages(msgs.filter((m) => m.kind === 'text'))

        stopEvents = await supportService.subscribeSession(sessionId!, (type, data) => {
          if (type === 'session.updated') {
            setSession(data as Session)
          } else if (type === 'message') {
            const m = data as Message
            if (m.kind === 'text') {
              setMessages((prev) => (prev.some((x) => x.id === m.id) ? prev : [...prev, m]))
            }
          }
        })
      } catch (e) {
        if (!active) return
        if (e instanceof Offline) setOffline(true)
        else setError(e instanceof Error ? e.message : 'Unable to load session.')
      }
    }

    load()
    return () => {
      active = false
      stopEvents?.()
    }
  }, [sessionId])

  useEffect(() => {
    endRef.current?.scrollIntoView({ behavior: 'smooth' })
  }, [messages.length])

  async function sendMessage() {
    if (!sessionId || !draft.trim() || sending) return
    setSending(true)
    setError('')
    try {
      const msg = await supportService.sendMessage(sessionId, draft.trim())
      setMessages((prev) => (prev.some((x) => x.id === msg.id) ? prev : [...prev, msg]))
      setDraft('')
    } catch (e) {
      if (e instanceof Offline) setOffline(true)
      else setError(e instanceof Error ? e.message : 'Could not send message.')
    } finally {
      setSending(false)
    }
  }

  async function endSession() {
    if (!sessionId) return
    try {
      const updated = await supportService.closeSession(sessionId)
      setSession(updated)
    } catch {
      router.push(ROUTES.SUPPORT)
    }
  }

  if (!sessionId) {
    return (
      <PageContainer narrow backTo={ROUTES.SUPPORT} backLabel="Support directory" title="Session not selected">
        <EmptyState
          title="No active session selected"
          description="Choose a counsellor from the directory to start a private session."
          action={<LinkButton href={ROUTES.SUPPORT}>Go to support directory</LinkButton>}
        />
      </PageContainer>
    )
  }

  const chatNickname = session?.nickname || profile.nickname

  return (
    <PageContainer
      narrow
      backTo={ROUTES.SUPPORT}
      backLabel="Support directory"
      eyebrow={chatNickname ? `Chat nickname: ${chatNickname}` : 'Private session'}
      statusLabel={session?.status === 'active' ? 'Connected' : session?.status === 'closed' ? 'Closed' : 'Waiting'}
      title={session?.staffName ? `Talking with ${session.staffName}` : 'Private support session'}
    >
      {offline && (
        <AlertBanner tone="warning" title="You need a connection to talk to someone">
          Connection lost. Offline emergency contacts are available on the{' '}
          <a href={ROUTES.SAFETY} style={{ fontWeight: 700, textDecoration: 'underline' }}>
            Safety screen
          </a>
          .
        </AlertBanner>
      )}

      {error && <AlertBanner tone="danger">{error}</AlertBanner>}

      {session?.status === 'waiting' && (
        <Card soft className="stack">
          <Badge tone="primary">In queue · {session.mode === 'audio' ? 'Audio call' : 'Text chat'}</Badge>
          <h2>A counsellor will be with you soon</h2>
          <p className="muted">
            Your chat nickname is <strong className="mono">{chatNickname}</strong>. Your email and real identity are never shared.
          </p>
          <div>
            <Button variant="ghost" size="sm" onClick={endSession}>
              Leave queue
            </Button>
          </div>
        </Card>
      )}

      {session && session.mode === 'audio' && session.status === 'active' && (
        <AlertBanner tone="info" title="Audio session ready">
          Audio mode is active alongside text messages so you can stay connected even on low bandwidth.
        </AlertBanner>
      )}

      <Card className="stack" label="Conversation messages">
        <div className="stack-sm" style={{ minHeight: 240, maxHeight: 420, overflowY: 'auto', paddingRight: 4 }}>
          {messages.length === 0 ? (
            <p className="muted" style={{ fontSize: '0.9rem' }}>
              {session?.status === 'active'
                ? 'You are connected. Say hello whenever you feel ready.'
                : 'Messages will appear here once your counsellor joins.'}
            </p>
          ) : (
            messages.map((m) => {
              const mine = m.from === 'survivor'
              return (
                <div
                  key={m.id}
                  style={{
                    alignSelf: mine ? 'flex-end' : 'flex-start',
                    maxWidth: '82%',
                    padding: '0.65rem 0.9rem',
                    borderRadius: 12,
                    background: mine ? 'var(--primary)' : 'var(--surface-container-low)',
                    color: mine ? 'var(--on-primary)' : 'var(--on-surface)',
                    border: mine ? 'none' : '1px solid var(--outline-variant)',
                  }}
                >
                  <div style={{ fontSize: '0.72rem', opacity: 0.8, marginBottom: 2 }}>
                    {mine ? chatNickname ?? 'You' : session?.staffName ?? 'Counsellor'}
                  </div>
                  <div>{m.body}</div>
                </div>
              )
            })
          )}
          <div ref={endRef} />
        </div>

        {session?.status !== 'closed' ? (
          <div className="stack-sm">
            <div className="row" style={{ alignItems: 'flex-end' }}>
              <div style={{ flex: '1 1 220px' }}>
                <Input
                  label="Message"
                  placeholder="Write a message…"
                  value={draft}
                  onChange={(e) => setDraft(e.target.value)}
                  onKeyDown={(e) => e.key === 'Enter' && sendMessage()}
                />
              </div>
              <Button disabled={sending || !draft.trim() || offline} onClick={sendMessage}>
                <Icon name="chat" size={16} />
                <span>Send</span>
              </Button>
            </div>
            <div className="row-between">
              <span className="muted" style={{ fontSize: '0.8125rem' }}>
                Private &amp; confidential
              </span>
              <Button variant="ghost" size="sm" onClick={endSession}>
                End session
              </Button>
            </div>
          </div>
        ) : (
          <AlertBanner tone="info" title="Session closed">
            This session has ended. Take good care of yourself—you can return anytime.
          </AlertBanner>
        )}
      </Card>
    </PageContainer>
  )
}
