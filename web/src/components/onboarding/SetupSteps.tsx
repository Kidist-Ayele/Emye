'use client'

import { useRouter } from 'next/navigation'
import { LANGUAGES } from '@/constants/languages'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import type { FaithPath } from '@/types/user.types'
import { PageContainer } from '@/components/layout'
import { AudioPlayer } from '@/components/shared'
import { Button, Card } from '@/components/ui'

export function LanguageStep() {
  const { update } = useProfile()
  const router = useRouter()

  return (
    <PageContainer narrow eyebrow="Step 1 · Language" title="Choose your language">
      <AudioPlayer textToRead="Welcome. Choose your preferred language to continue privately at your own pace." />
      <div className="stack">
        {LANGUAGES.map((l) => (
          <Button
            key={l.code}
            variant="secondary"
            block
            onClick={async () => {
              await update({ language: l.code })
              router.push(ROUTES.ONBOARDING.ROLE)
            }}
          >
            {l.label}
          </Button>
        ))}
      </div>
    </PageContainer>
  )
}

export function RoleSelectionStep() {
  const { update } = useProfile()
  const router = useRouter()

  return (
    <PageContainer
      narrow
      backTo={ROUTES.ONBOARDING.LANGUAGE}
      backLabel="Language"
      eyebrow="Private & anonymous · No name needed"
      title="How can we help?"
      subtitle="You do not need to share your name, phone number, or what happened to begin."
    >
      <AudioPlayer textToRead="How can we help? Choose I am a survivor for private healing and care, or choose I want to support someone for the supporter guide." />
      <div className="stack">
        <button
          type="button"
          className="card"
          style={{ textAlign: 'left', cursor: 'pointer' }}
          onClick={async () => {
            await update({ door: 'survivor' })
            router.push(ROUTES.ONBOARDING.PATH)
          }}
        >
          <h2>I&apos;m a survivor</h2>
          <p className="muted">Private healing, support, journal, and help when you are ready</p>
        </button>
        <button
          type="button"
          className="card"
          style={{ textAlign: 'left', cursor: 'pointer' }}
          onClick={async () => {
            await update({ door: 'supporter', onboarded: true })
            router.replace(ROUTES.SUPPORTER)
          }}
        >
          <h2>I know a survivor and want to help</h2>
          <p className="muted">Learn how to listen and support safely. Kept separate from survivor data.</p>
        </button>
      </div>
    </PageContainer>
  )
}

const PATHS: { id: FaithPath; label: string }[] = [
  { id: 'orthodox', label: 'Orthodox Christian' },
  { id: 'muslim', label: 'Muslim' },
  { id: 'protestant', label: 'Protestant Christian' },
  { id: 'catholic', label: 'Catholic Christian' },
  { id: 'neutral', label: 'Without religion (psychological path)' },
]

export function PathStep() {
  const { update } = useProfile()
  const router = useRouter()

  return (
    <PageContainer
      narrow
      backTo={ROUTES.ONBOARDING.ROLE}
      eyebrow="Your choice"
      title="Choose your healing path"
      subtitle="You can change this later in settings."
    >
      <div className="stack">
        {PATHS.map((p) => (
          <Button
            key={p.id}
            variant="secondary"
            block
            onClick={async () => {
              await update({ faithPath: p.id })
              router.push(ROUTES.ONBOARDING.FIRST_STEP)
            }}
          >
            {p.label}
          </Button>
        ))}
      </div>
    </PageContainer>
  )
}

export function FirstStepQuestion() {
  const { update } = useProfile()
  const router = useRouter()

  const done = async (answer: 'recent' | 'not_recent' | 'skipped') => {
    await update({ firstStep: answer, onboarded: true })
    router.replace(answer === 'recent' ? ROUTES.URGENT_CARE : ROUTES.DASHBOARD)
  }

  return (
    <PageContainer narrow eyebrow="Gentle check-in" title="One gentle question">
      <Card soft>
        <p style={{ fontSize: '1.05rem', fontWeight: 600 }}>Did this happen in the last 5 days?</p>
        <p className="muted" style={{ fontSize: '0.875rem' }}>
          You can skip this question. If it happened recently, we can share time-sensitive medical options right away.
        </p>
      </Card>
      <div className="stack">
        <Button block onClick={() => done('recent')}>
          Yes
        </Button>
        <Button variant="secondary" block onClick={() => done('not_recent')}>
          No
        </Button>
        <Button variant="ghost" block onClick={() => done('skipped')}>
          Skip for now
        </Button>
      </div>
    </PageContainer>
  )
}
