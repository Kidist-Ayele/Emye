'use client'

import { useId, type RefObject } from 'react'
import { useTranslation } from '@/contexts/LanguageContext'
import { suggestSafeNickname } from '@/lib/validations'
import './ProfileSetup.css'

function UserIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 12a4.5 4.5 0 1 0-4.5-4.5A4.5 4.5 0 0 0 12 12Zm0 2c-4.4 0-7.5 2.3-7.5 5v1a1 1 0 0 0 1 1h13a1 1 0 0 0 1-1v-1c0-2.7-3.1-5-7.5-5Z" />
    </svg>
  )
}

function MailFilledIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M4 5.5A2.5 2.5 0 0 0 1.5 8v8A2.5 2.5 0 0 0 4 18.5h16a2.5 2.5 0 0 0 2.5-2.5V8A2.5 2.5 0 0 0 20 5.5H4Zm0 2 8 5.1L20 7.5v.3l-8 5.1-8-5.1v-.3Z" />
    </svg>
  )
}

function MailOutlineIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="3" y="5" width="18" height="14" rx="2.5" />
      <path d="m4 7 8 5.5L20 7" />
    </svg>
  )
}

function SparkleIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.75" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m12 3 1.9 5.1L19 10l-5.1 1.9L12 17l-1.9-5.1L5 10l5.1-1.9L12 3Z" />
    </svg>
  )
}

function BulbIcon({ size = 15 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M9 18h6" />
      <path d="M10 21h4" />
      <path d="M12 3a6 6 0 0 0-3.8 10.6c.6.5 1.1 1.3 1.3 2.1l.2.8h4.6l.2-.8c.2-.8.7-1.6 1.3-2.1A6 6 0 0 0 12 3Z" />
    </svg>
  )
}

type ProfileIdentityFieldsProps = {
  nickname: string
  email: string
  emailNotifications: boolean
  errors: { nickname?: string; email?: string }
  showDescriptions?: boolean
  nicknameRef?: RefObject<HTMLInputElement | null>
  emailRef?: RefObject<HTMLInputElement | null>
  onNicknameChange: (value: string) => void
  onEmailChange: (value: string) => void
  onEmailNotificationsChange: (checked: boolean) => void
}

/** Shared form cards for choosing a display nickname and notification email. */
export function ProfileIdentityFields({
  nickname,
  email,
  emailNotifications,
  errors,
  showDescriptions = false,
  nicknameRef,
  emailRef,
  onNicknameChange,
  onEmailChange,
  onEmailNotificationsChange,
}: ProfileIdentityFieldsProps) {
  const { t } = useTranslation()
  const nicknameId = useId()
  const emailId = useId()
  const checkboxId = useId()
  const nicknameErrorId = `${nicknameId}-error`
  const emailErrorId = `${emailId}-error`

  return (
    <div className="pf-fields-stack">
      <div className="pf-section-card">
        <span className="pf-section-icon" aria-hidden="true">
          <UserIcon size={16} />
        </span>
        <div className="pf-section-body">
          <label className="pf-field-label" htmlFor={nicknameId}>
            {t('onboard.profile.nicknameLabel')}
          </label>
          {showDescriptions && (
            <p className="pf-field-hint">
              Shown on your screen and in support chats. Use an alias rather than your real name if you prefer privacy.
            </p>
          )}
          <div className="pf-input-wrap">
            <input
              ref={nicknameRef}
              id={nicknameId}
              name="nickname"
              type="text"
              className="pf-input"
              required
              minLength={2}
              maxLength={32}
              autoComplete="nickname"
              enterKeyHint="next"
              placeholder={t('onboard.profile.nicknamePlaceholder')}
              value={nickname}
              aria-invalid={errors.nickname ? 'true' : undefined}
              aria-describedby={errors.nickname ? nicknameErrorId : undefined}
              onChange={(e) => onNicknameChange(e.target.value)}
            />
            <span className="pf-input-icon" aria-hidden="true">
              <SparkleIcon size={15} />
            </span>
          </div>
          {errors.nickname && (
            <span id={nicknameErrorId} className="pf-error" role="alert">
              {errors.nickname}
            </span>
          )}
          <div>
            <button
              type="button"
              className="pf-suggest-btn"
              onClick={() => onNicknameChange(suggestSafeNickname())}
            >
              <BulbIcon size={14} />
              <span>Suggest a safe nickname</span>
            </button>
          </div>
        </div>
      </div>

      <div className="pf-section-card">
        <span className="pf-section-icon" aria-hidden="true">
          <MailFilledIcon size={16} />
        </span>
        <div className="pf-section-body">
          <label className="pf-field-label" htmlFor={emailId}>
            {t('onboard.profile.emailLabel')}
          </label>
          {showDescriptions && (
            <p className="pf-field-hint">
              Used to notify you when new lessons or updates are added. Use a private inbox that only you access.
            </p>
          )}
          <div className="pf-input-wrap">
            <input
              ref={emailRef}
              id={emailId}
              name="email"
              type="email"
              className="pf-input"
              required
              autoComplete="email"
              autoCorrect="off"
              autoCapitalize="none"
              spellCheck={false}
              enterKeyHint="done"
              placeholder={t('onboard.profile.emailPlaceholder')}
              value={email}
              aria-invalid={errors.email ? 'true' : undefined}
              aria-describedby={errors.email ? emailErrorId : undefined}
              onChange={(e) => onEmailChange(e.target.value)}
            />
            <span className="pf-input-icon" aria-hidden="true">
              <MailOutlineIcon size={16} />
            </span>
          </div>
          {errors.email && (
            <span id={emailErrorId} className="pf-error" role="alert">
              {errors.email}
            </span>
          )}
          <label className="pf-checkbox-row" htmlFor={checkboxId}>
            <input
              id={checkboxId}
              name="emailNotifications"
              type="checkbox"
              className="pf-checkbox"
              checked={emailNotifications}
              onChange={(e) => onEmailNotificationsChange(e.target.checked)}
            />
            <span>{t('onboard.profile.notifyOptIn')}</span>
          </label>
        </div>
      </div>
    </div>
  )
}
