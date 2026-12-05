'use client'

import { useEffect, useState } from 'react'
import { useRouter, useSearchParams } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useSpeech } from '@/hooks/useSpeech'
import { journalService } from '@/services/journal.service'
import { PageContainer } from '@/components/layout'
import { AlertBanner, Badge, Button, Card, Icon, Textarea } from '@/components/ui'

const PROMPTS = [
  'Today I noticed…',
  'What is one small thing that helped me breathe today?',
  'Something I want to remind myself right now…',
  'A safe place or moment I felt steady…',
]

export function JournalEditorView() {
  const router = useRouter()
  const searchParams = useSearchParams()
  const entryId = searchParams.get('id')
  const { listening, error: speechError, startDictation } = useSpeech()

  const [text, setText] = useState('')
  const [selectedPrompt, setSelectedPrompt] = useState('')
  const [showPrompts, setShowPrompts] = useState(true)
  const [createdAt, setCreatedAt] = useState('')
  const [saving, setSaving] = useState(false)
  const [error, setError] = useState('')

  useEffect(() => {
    if (!entryId) return
    journalService.get(entryId).then((existing) => {
      if (existing) {
        setText(existing.text)
        setSelectedPrompt(existing.prompt ?? '')
        setCreatedAt(existing.createdAt)
      }
    })
  }, [entryId])

  async function handleSave() {
    if (!text.trim()) {
      setError('Write a few words before saving.')
      return
    }
    setError('')
    setSaving(true)
    await journalService.save({
      id: entryId ?? undefined,
      text,
      prompt: selectedPrompt || undefined,
      createdAt: createdAt || undefined,
    })
    setSaving(false)
    router.push(ROUTES.JOURNAL)
  }

  async function handleDelete() {
    if (!entryId) return
    await journalService.remove(entryId)
    router.push(ROUTES.JOURNAL)
  }

  return (
    <PageContainer
      narrow
      backTo={ROUTES.JOURNAL}
      backLabel="All entries"
      eyebrow="PIN-protected · On this device only"
      statusLabel="Works offline"
      title={entryId ? 'Edit journal entry' : 'New journal entry'}
    >
      <Card soft className="stack-sm">
        <div className="row-between">
          <span style={{ fontWeight: 700, fontSize: '0.875rem', color: 'var(--primary)' }}>
            Optional gentle prompt
          </span>
          <Button variant="secondary" size="sm" onClick={() => setShowPrompts((s) => !s)}>
            {showPrompts ? 'Hide' : 'Show prompts'}
          </Button>
        </div>

        {showPrompts && (
          <div className="row" style={{ gap: '0.5rem' }}>
            {PROMPTS.map((p) => (
              <Button
                key={p}
                size="sm"
                variant={selectedPrompt === p ? 'soft' : 'secondary'}
                onClick={() => setSelectedPrompt(selectedPrompt === p ? '' : p)}
              >
                {p}
              </Button>
            ))}
          </div>
        )}
      </Card>

      <Card className="stack">
        <Textarea
          label={selectedPrompt ? `Prompt: ${selectedPrompt}` : 'Your private thoughts'}
          placeholder="Write freely at your own pace. Only you can read this."
          value={text}
          error={error || undefined}
          onChange={(e) => setText(e.target.value)}
          rows={8}
        />

        <div className="row-between">
          <div className="row" style={{ gap: '0.5rem' }}>
            <Button
              variant="secondary"
              size="sm"
              disabled={listening}
              onClick={() =>
                startDictation((spoken) =>
                  setText((prev) => (prev ? `${prev.trim()} ${spoken}` : spoken)),
                )
              }
              aria-label="Voice dictation (optional)"
            >
              <Icon name="mic" size={16} />
              <span>{listening ? 'Listening…' : 'Dictate (optional)'}</span>
            </Button>
            <Badge>Never recorded without permission</Badge>
          </div>
          <span className="muted mono" style={{ fontSize: '0.8125rem' }}>
            {text.length} characters
          </span>
        </div>

        {speechError && <AlertBanner tone="info">{speechError}</AlertBanner>}

        <div className="row-between">
          {entryId ? (
            <Button variant="ghost" onClick={handleDelete}>
              Delete entry
            </Button>
          ) : (
            <span />
          )}
          <Button onClick={handleSave} disabled={saving}>
            <Icon name="lock" size={16} />
            <span>{saving ? 'Encrypting…' : 'Save entry'}</span>
          </Button>
        </div>
      </Card>

      <AlertBanner tone="privacy" title="Saved locally only">
        This entry is encrypted with AES-GCM using your PIN and stored only in this browser&apos;s private database.
      </AlertBanner>
    </PageContainer>
  )
}
