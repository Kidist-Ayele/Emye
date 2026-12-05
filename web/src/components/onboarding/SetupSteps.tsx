'use client'

import { useEffect, useRef, useState, type FormEvent } from 'react'
import Link from 'next/link'
import { useRouter } from 'next/navigation'
import { LANGUAGES } from '@/constants/languages'
import { ROUTES } from '@/constants/routes'
import { useProfile, useTranslation } from '@/contexts/LanguageContext'
import { validateProfileIdentity } from '@/lib/validations'
import { authService } from '@/services/auth.service'
import type { FaithPath } from '@/types/user.types'
import { PageContainer } from '@/components/layout'
import { AudioPlayer } from '@/components/shared'
import { Button, Card, Icon } from '@/components/ui'
import { ProfileIdentityFields } from './ProfileIdentityFields'
import './ProfileSetup.css'

export function LanguageStep() {
  const { update } = useProfile()
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <PageContainer narrow eyebrow={t('onboard.lang.eyebrow')} title={t('onboard.lang.title')}>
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
  const { t } = useTranslation()
  const router = useRouter()

  return (
    <PageContainer
      narrow
      backTo={ROUTES.ONBOARDING.LANGUAGE}
      backLabel="Language"
      eyebrow="Private & protected"
      title="How can we help?"
      subtitle="Select how you want to use ኀላዊ. You will choose a nickname and email on the next step."
    >
      <AudioPlayer textToRead="How can we help? Choose I am a survivor for private healing and care, or choose I want to support someone for the supporter guide." />
      <div className="stack">
        <button
          type="button"
          className="card"
          style={{ textAlign: 'left', cursor: 'pointer' }}
          onClick={async () => {
            await update({ door: 'survivor' })
            router.push(ROUTES.ONBOARDING.PROFILE)
          }}
        >
          <h2>{t('onboard.role.survivorTitle')}</h2>
          <p className="muted">{t('onboard.role.survivorDesc')}</p>
        </button>
        <button
          type="button"
          className="card"
          style={{ textAlign: 'left', cursor: 'pointer' }}
          onClick={async () => {
            await update({ door: 'supporter' })
            router.push(ROUTES.ONBOARDING.PROFILE)
          }}
        >
          <h2>{t('onboard.role.supporterTitle')}</h2>
          <p className="muted">{t('onboard.role.supporterDesc')}</p>
        </button>
      </div>
    </PageContainer>
  )
}

export function ProfileSetupStep() {
  const { profile, ready, update } = useProfile()
  const { t } = useTranslation()
  const router = useRouter()
  const [nickname, setNickname] = useState('')
  const [email, setEmail] = useState('')
  const [emailNotifications, setEmailNotifications] = useState(true)
  const [errors, setErrors] = useState<{ nickname?: string; email?: string }>({})
  const [busy, setBusy] = useState(false)
  const nicknameRef = useRef<HTMLInputElement>(null)
  const emailRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    if (!ready) return
    if (!profile.door) {
      router.replace(ROUTES.ONBOARDING.ROLE)
      return
    }
    if (profile.nickname) setNickname((prev) => prev || profile.nickname || '')
    if (profile.email) setEmail((prev) => prev || profile.email || '')
    if (profile.emailNotifications !== undefined) setEmailNotifications(profile.emailNotifications)
  }, [ready, profile.door, profile.nickname, profile.email, profile.emailNotifications, router])

  async function handleSubmit(e: FormEvent) {
    e.preventDefault()
    const result = validateProfileIdentity(nickname, email)
    setErrors(result.errors)
    if (result.errors.nickname) {
      nicknameRef.current?.focus()
      return
    }
    if (result.errors.email) {
      emailRef.current?.focus()
      return
    }

    setBusy(true)
    try {
      const isSupporter = profile.door === 'supporter'
      await update({
        nickname: result.nickname,
        email: result.email,
        emailNotifications,
        ...(isSupporter ? { onboarded: true } : {}),
      })
      void authService
        .syncProfile({
          nickname: result.nickname,
          email: result.email,
          emailNotifications,
        })
        .catch(() => {})

      if (isSupporter) {
        router.replace(ROUTES.SUPPORTER)
      } else {
        router.push(ROUTES.ONBOARDING.PATH)
      }
    } finally {
      setBusy(false)
    }
  }

  return (
    <main id="main-content" className="pf-stage" aria-labelledby="profile-setup-heading">
      <div className="pf-bg-blob-left" aria-hidden="true" />
      <div className="pf-bg-blob-bottom" aria-hidden="true" />
      <div className="pf-bg-blob-right" aria-hidden="true" />

      <svg width="160" height="170" viewBox="0 0 160 170" fill="none" className="pf-leaf-tl" aria-hidden="true">
        <path d="M12 10C48 44 74 78 96 124" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" />
        <path d="M22 44c22-8 44-4 58 10-20 12-43 8-58-10Z" fill="currentColor" fillOpacity="0.28" />
        <path d="M48 80c24-10 46-4 60 12-22 12-45 6-60-12Z" fill="currentColor" fillOpacity="0.24" />
        <path d="M62 28c10-16 26-24 44-22-4 18-20 26-44 22Z" fill="currentColor" fillOpacity="0.22" />
      </svg>

      <svg width="200" height="210" viewBox="0 0 200 210" fill="none" className="pf-leaf-bl" aria-hidden="true">
        <path d="M14 196C46 142 78 98 118 52" stroke="currentColor" strokeWidth="2.4" strokeLinecap="round" />
        <path d="M36 154c-12-24-4-48 16-64 14 22 6 48-16 64Z" fill="currentColor" fillOpacity="0.3" />
        <path d="M68 122c24-10 48-2 62 16-24 12-46 4-62-16Z" fill="currentColor" fillOpacity="0.24" />
        <path d="M88 86c-6-22 4-44 24-56 8 22-2 44-24 56Z" fill="currentColor" fillOpacity="0.24" />
      </svg>

      <div className="pf-wrap">
        <div className="pf-back-row">
          <Link href={ROUTES.ONBOARDING.ROLE} className="pf-back-link">
            <Icon name="arrow-back" size={16} />
            <span>{t('onboard.profile.back')}</span>
          </Link>
        </div>

        <section className="pf-card">
          <div className="pf-card-ornament" aria-hidden="true">
            <div className="pf-card-wash" />
            <svg width="160" height="145" viewBox="0 0 160 145" fill="none" className="pf-card-sprig">
              <path d="M145 14C116 42 94 74 78 112" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" />
              <path d="M126 36c-20-6-38 2-46 18 18 6 36-2 46-18Z" fill="currentColor" fillOpacity="0.28" />
              <path d="M108 66c-20-4-36 6-42 22 18 4 36-4 42-22Z" fill="currentColor" fillOpacity="0.24" />
              <path d="M128 58c8 16 4 34-8 46-12-12-8-32 8-46Z" fill="currentColor" fillOpacity="0.22" />
            </svg>
            <svg width="142" height="38" viewBox="0 0 142 38" fill="none" className="pf-card-heart">
              <path
                d="M4 28c30-6 58-2 78-10 8-3 10-12 3-14-6-2-10 5-6 11-5-6-13-8-16-2-3 7 6 14 16 14 22 0 42-8 60-6"
                stroke="currentColor"
                strokeWidth="1.8"
                strokeLinecap="round"
                strokeLinejoin="round"
              />
            </svg>
          </div>

          <header className="pf-header">
            <span className="pf-step-pill">
              <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
                <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4.4 0-7.5 2.3-7.5 5v1a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-1c0-2.7-3.1-5-7.5-5Z" />
              </svg>
              <span>{t('onboard.profile.pill')}</span>
            </span>
            <h1 id="profile-setup-heading" className="pf-title">
              {t('onboard.profile.title')}
            </h1>
            <p className="pf-subtitle">{t('onboard.profile.sub')}</p>
          </header>

          <form className="pf-form" onSubmit={handleSubmit} noValidate aria-labelledby="profile-setup-heading">
            <ProfileIdentityFields
              nickname={nickname}
              email={email}
              emailNotifications={emailNotifications}
              errors={errors}
              showDescriptions={false}
              nicknameRef={nicknameRef}
              emailRef={emailRef}
              onNicknameChange={(value) => {
                setNickname(value)
                if (errors.nickname) setErrors((prev) => ({ ...prev, nickname: undefined }))
              }}
              onEmailChange={(value) => {
                setEmail(value)
                if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
              }}
              onEmailNotificationsChange={setEmailNotifications}
            />
            <button type="submit" className="pf-submit-btn" disabled={busy}>
              <span>{busy ? t('onboard.profile.saving') : t('onboard.profile.continue')}</span>
              {!busy && (
                <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
                  <path d="M5 12h14" />
                  <path d="m13 6 6 6-6 6" />
                </svg>
              )}
            </button>
          </form>
        </section>
      </div>
    </main>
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
  const { profile, ready, update } = useProfile()
  const { t } = useTranslation()
  const router = useRouter()

  useEffect(() => {
    if (ready && (!profile.nickname || !profile.email)) {
      router.replace(ROUTES.ONBOARDING.PROFILE)
    }
  }, [ready, profile.nickname, profile.email, router])

  return (
    <PageContainer
      narrow
      backTo={ROUTES.ONBOARDING.PROFILE}
      backLabel={t('onboard.path.back')}
      eyebrow={t('onboard.path.eyebrow')}
      title={t('onboard.path.title')}
      subtitle={t('onboard.path.sub')}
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
  const { profile, ready, update } = useProfile()
  const { t } = useTranslation()
  const router = useRouter()

  useEffect(() => {
    if (ready && (!profile.nickname || !profile.email)) {
      router.replace(ROUTES.ONBOARDING.PROFILE)
    }
  }, [ready, profile.nickname, profile.email, router])

  const done = async (answer: 'recent' | 'not_recent' | 'skipped') => {
    await update({ firstStep: answer, onboarded: true })
    router.replace(answer === 'recent' ? ROUTES.URGENT_CARE : ROUTES.DASHBOARD)
  }

  return (
    <PageContainer narrow eyebrow={t('onboard.first.eyebrow')} title={t('onboard.first.title')}>
      <Card soft>
        <p style={{ fontSize: '1.05rem', fontWeight: 600 }}>{t('onboard.first.q')}</p>
        <p className="muted" style={{ fontSize: '0.875rem' }}>
          {t('onboard.first.hint')}
        </p>
      </Card>
      <div className="stack">
        <Button block onClick={() => done('recent')}>
          {t('onboard.first.yes')}
        </Button>
        <Button variant="secondary" block onClick={() => done('not_recent')}>
          {t('onboard.first.no')}
        </Button>
        <Button variant="ghost" block onClick={() => done('skipped')}>
          {t('onboard.first.skip')}
        </Button>
      </div>
    </PageContainer>
  )
}
