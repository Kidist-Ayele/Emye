'use client'

import { useEffect, useState, type FormEvent } from 'react'
import { LANGUAGES } from '@/constants/languages'
import { ROUTES } from '@/constants/routes'
import { useProfile, useTranslation } from '@/contexts/LanguageContext'
import { validateProfileIdentity } from '@/lib/validations'
import { authService } from '@/services/auth.service'
import type { Lang } from '@/types/user.types'
import { VoiceToggle } from '@/components/accessibility/VoiceToggle'
import { PageContainer } from '@/components/layout'
import { ProfileIdentityFields } from '@/components/onboarding/ProfileIdentityFields'
import { AlertBanner, Button, Card, LinkButton, Select } from '@/components/ui'

export function SettingsView() {
  const { profile, update } = useProfile()
  const { t } = useTranslation()
  const [nickname, setNickname] = useState(profile.nickname ?? '')
  const [email, setEmail] = useState(profile.email ?? '')
  const [emailNotifications, setEmailNotifications] = useState(profile.emailNotifications ?? true)
  const [errors, setErrors] = useState<{ nickname?: string; email?: string }>({})
  const [saved, setSaved] = useState(false)

  useEffect(() => {
    setNickname(profile.nickname ?? '')
    setEmail(profile.email ?? '')
    setEmailNotifications(profile.emailNotifications ?? true)
  }, [profile.nickname, profile.email, profile.emailNotifications])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setSaved(false)
    const result = validateProfileIdentity(nickname, email)
    setErrors(result.errors)
    if (result.errors.nickname || result.errors.email) return

    await update({
      nickname: result.nickname,
      email: result.email,
      emailNotifications,
    })
    void authService
      .syncProfile({
        nickname: result.nickname,
        email: result.email,
        emailNotifications,
      })
      .catch(() => {})
    setSaved(true)
  }

  return (
    <PageContainer
      narrow
      backTo={ROUTES.DASHBOARD}
      backLabel={t('settings.back')}
      eyebrow={t('settings.eyebrow')}
      title={t('settings.title')}
      subtitle={t('settings.sub')}
      listenText="Profile and accessibility settings. Update your nickname, notification email, voice mode, language, or healing path."
    >
      <Card>
        <form className="stack" onSubmit={saveProfile} noValidate>
          <h2>{t('settings.profileTitle')}</h2>
          <ProfileIdentityFields
            nickname={nickname}
            email={email}
            emailNotifications={emailNotifications}
            errors={errors}
            onNicknameChange={(value) => {
              setNickname(value)
              setSaved(false)
              if (errors.nickname) setErrors((prev) => ({ ...prev, nickname: undefined }))
            }}
            onEmailChange={(value) => {
              setEmail(value)
              setSaved(false)
              if (errors.email) setErrors((prev) => ({ ...prev, email: undefined }))
            }}
            onEmailNotificationsChange={(checked) => {
              setEmailNotifications(checked)
              setSaved(false)
            }}
          />
          {saved && <AlertBanner tone="info">{t('settings.profileSaved')}</AlertBanner>}
          <div>
            <Button type="submit" size="sm">
              {t('settings.saveProfile')}
            </Button>
          </div>
        </form>
      </Card>

      <Card className="stack">
        <h2>{t('settings.voiceTitle')}</h2>
        <p className="muted" style={{ fontSize: '0.875rem' }}>
          {t('settings.voiceDesc')}
        </p>
        <VoiceToggle />
      </Card>

      <Card className="stack">
        <Select
          label={t('settings.langLabel')}
          hint={t('settings.langHint')}
          value={profile.language}
          onChange={(e) => update({ language: e.target.value as Lang })}
        >
          {LANGUAGES.map((l) => (
            <option key={l.code} value={l.code}>
              {l.label}
            </option>
          ))}
        </Select>
      </Card>

      <Card to={ROUTES.ONBOARDING.PATH} label={t('settings.pathTitle')}>
        <strong style={{ display: 'block', marginBottom: 4 }}>{t('settings.pathTitle')}</strong>
        <span className="muted" style={{ fontSize: '0.875rem' }}>
          {t('settings.pathCurrent', { path: profile.faithPath ?? t('settings.pathUnset') })}
        </span>
      </Card>

      <AlertBanner tone="privacy" title={t('settings.disguiseTitle')}>
        {t('settings.disguiseDesc')}
      </AlertBanner>

      <LinkButton href={ROUTES.DASHBOARD} variant="secondary" block>
        {t('settings.returnDash')}
      </LinkButton>
    </PageContainer>
  )
}
