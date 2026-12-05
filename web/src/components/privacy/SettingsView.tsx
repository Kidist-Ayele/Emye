'use client'

import Link from 'next/link'
import { useEffect, useMemo, useState, type FormEvent } from 'react'
import { LANGUAGES } from '@/constants/languages'
import { ROUTES } from '@/constants/routes'
import { useProfile, useTranslation } from '@/contexts/LanguageContext'
import { useLock } from '@/contexts/LockContext'
import { speakText, stopSpeaking } from '@/hooks/useAudio'
import { AUTO_LOCK_MS } from '@/lib/constants'
import { resolveDisplay } from '@/lib/display-preferences'
import { validateProfileIdentity } from '@/lib/validations'
import { authService } from '@/services/auth.service'
import { learningRepository } from '@/services/learning.service'
import { supporterProgressRepository } from '@/services/supporter.service'
import type { ContrastMode, DisplayPreferences, Lang, MotionMode, TextSize } from '@/types/user.types'
import { ProfileIdentityFields } from '@/components/onboarding/ProfileIdentityFields'
import { AlertBanner, ChoiceGroup, Icon, Modal, Select, Switch } from '@/components/ui'
import { SettingsFact, SettingsSection } from './SettingsSection'
import './Settings.css'

type Draft = {
  language: Lang
  voice: boolean
  reminders: boolean
  display: DisplayPreferences
}

type ClearTarget = 'learning' | 'supporter'

const TEXT_SCALE: Record<TextSize, number> = { default: 1, large: 1.12, xlarge: 1.25 }

const CLEAR_COPY: Record<ClearTarget, { title: string; body: string; done: string }> = {
  learning: {
    title: 'Clear course progress?',
    body: 'Your started courses, completed lessons and recent activity will be deleted from this phone. Courses themselves stay available.',
    done: 'Course progress cleared from this phone.',
  },
  supporter: {
    title: 'Clear supporter guide progress?',
    body: 'The record of which supporter modules you have read will be deleted from this phone.',
    done: 'Supporter guide progress cleared from this phone.',
  },
}

function sameDraft(a: Draft, b: Draft): boolean {
  return (
    a.language === b.language &&
    a.voice === b.voice &&
    a.reminders === b.reminders &&
    a.display.textSize === b.display.textSize &&
    a.display.contrast === b.display.contrast &&
    a.display.motion === b.display.motion &&
    a.display.underlineLinks === b.display.underlineLinks
  )
}

export function SettingsView() {
  const { profile, ready, update } = useProfile()
  const { t } = useTranslation()
  const { lock } = useLock()

  const saved: Draft = useMemo(
    () => ({
      language: profile.language,
      voice: profile.voice,
      reminders: profile.reminders,
      display: resolveDisplay(profile.display),
    }),
    [profile],
  )

  // `draft` is null until the person changes something; Cancel simply drops it.
  const [draft, setDraft] = useState<Draft | null>(null)
  const form = draft ?? saved
  const dirty = draft !== null && !sameDraft(draft, saved)

  const [saving, setSaving] = useState(false)
  const [feedback, setFeedback] = useState<{ tone: 'ok' | 'error'; text: string } | null>(null)
  const [clearTarget, setClearTarget] = useState<ClearTarget | null>(null)

  const isSupporter = profile.door === 'supporter'
  const lockMinutes = Math.round(AUTO_LOCK_MS / 60000)

  // Profile & email (from feat/profile-onboarding). Saved locally and synced to the server,
  // so it has its own form and Save button, separate from the on-device preferences below.
  const [nickname, setNickname] = useState(profile.nickname ?? '')
  const [email, setEmail] = useState(profile.email ?? '')
  const [emailNotifications, setEmailNotifications] = useState(profile.emailNotifications ?? true)
  const [profileErrors, setProfileErrors] = useState<{ nickname?: string; email?: string }>({})
  const [profileSaved, setProfileSaved] = useState(false)

  useEffect(() => {
    setNickname(profile.nickname ?? '')
    setEmail(profile.email ?? '')
    setEmailNotifications(profile.emailNotifications ?? true)
  }, [profile.nickname, profile.email, profile.emailNotifications])

  async function saveProfile(e: FormEvent) {
    e.preventDefault()
    setProfileSaved(false)
    const result = validateProfileIdentity(nickname, email)
    setProfileErrors(result.errors)
    if (result.errors.nickname || result.errors.email) return
    await update({ nickname: result.nickname, email: result.email, emailNotifications })
    void authService
      .syncProfile({ nickname: result.nickname, email: result.email, emailNotifications })
      .catch(() => {})
    setProfileSaved(true)
  }

  function change(patch: Partial<Draft>) {
    setFeedback(null)
    setDraft({ ...form, ...patch })
  }

  function changeDisplay(patch: Partial<DisplayPreferences>) {
    change({ display: { ...form.display, ...patch } })
  }

  async function handleSave() {
    if (!draft) return
    setSaving(true)
    try {
      const turnedVoiceOn = draft.voice && !saved.voice
      await update({ language: draft.language, voice: draft.voice, reminders: draft.reminders, display: draft.display })
      setDraft(null)
      setFeedback({ tone: 'ok', text: 'Settings saved. They apply on this phone only.' })
      if (turnedVoiceOn) speakText('Voice mode is on', draft.language)
    } catch {
      setFeedback({ tone: 'error', text: 'Settings could not be saved. If the app was locked, unlock it and try again.' })
    } finally {
      setSaving(false)
    }
  }

  function handleCancel() {
    setDraft(null)
    setFeedback({ tone: 'ok', text: 'Changes discarded.' })
  }

  async function handleClear() {
    const target = clearTarget
    setClearTarget(null)
    if (!target) return
    try {
      if (target === 'learning') await learningRepository.clear()
      else await supporterProgressRepository.clear()
      setFeedback({ tone: 'ok', text: CLEAR_COPY[target].done })
    } catch {
      setFeedback({ tone: 'error', text: 'That could not be cleared. Unlock the app and try again.' })
    }
  }

  function handleLockNow() {
    stopSpeaking()
    lock()
    window.location.replace(ROUTES.GATE)
  }

  const previewStyle = { fontSize: `${TEXT_SCALE[form.display.textSize]}rem` }

  return (
    <main id="main-content" className="ui-page st-page" aria-labelledby="st-title">
      <header className="st-head">
        <p className="ui-eyebrow">{t('settings.title')}</p>
        <h1 id="st-title" tabIndex={-1}>
          {t('nav.settings')}
        </h1>
        <p className="ui-lede">
          Choose how the app looks, sounds and reminds you. Everything here is saved on this phone, encrypted with your PIN.
        </p>
      </header>

      <div className="st-layout">
        <nav className="st-nav" aria-label="Settings sections">
          <a href="#profile">
            <Icon name="users" size={16} /> Profile
          </a>
          <a href="#privacy">
            <Icon name="shield" size={16} /> Privacy
          </a>
          <a href="#communication">
            <Icon name="bell" size={16} /> Communication
          </a>
          <a href="#accessibility">
            <Icon name="eye" size={16} /> Accessibility
          </a>
          <a href="#data">
            <Icon name="lock" size={16} /> Your data
          </a>
        </nav>

        <div className="st-content">
          {!ready && (
            <p className="st-loading" role="status">
              Loading your settings…
            </p>
          )}

          <SettingsSection
            id="profile"
            icon="users"
            title={t('settings.profileTitle')}
            description="Your nickname and email are saved on this phone and sent to the service, so it can show your nickname and email you updates if you choose."
          >
            <form className="stack st-profile-form" onSubmit={saveProfile} noValidate>
              <ProfileIdentityFields
                nickname={nickname}
                email={email}
                emailNotifications={emailNotifications}
                errors={profileErrors}
                onNicknameChange={(value) => {
                  setNickname(value)
                  setProfileSaved(false)
                  if (profileErrors.nickname) setProfileErrors((prev) => ({ ...prev, nickname: undefined }))
                }}
                onEmailChange={(value) => {
                  setEmail(value)
                  setProfileSaved(false)
                  if (profileErrors.email) setProfileErrors((prev) => ({ ...prev, email: undefined }))
                }}
                onEmailNotificationsChange={(checked) => {
                  setEmailNotifications(checked)
                  setProfileSaved(false)
                }}
              />
              {profileSaved && (
                <p className="st-feedback st-feedback--ok" role="status">
                  <Icon name="check" size={16} /> {t('settings.profileSaved')}
                </p>
              )}
              <div>
                <button type="submit" className="ui-pill-btn">
                  {t('settings.saveProfile')}
                </button>
              </div>
            </form>
          </SettingsSection>

          <SettingsSection
            id="privacy"
            icon="shield"
            title="Privacy & protection"
            description="These protections are built in and always on. They are explained here, and you can't turn them off."
          >
            <div className="st-facts">
              <SettingsFact icon="lock" title="Disguised as “Notes”">
                The app name, icon and browser tab always say “Notes”. Nothing mentions this app before your PIN.
              </SettingsFact>
              <SettingsFact icon="shield" title="Encrypted on this phone">
                Your journal, course progress and settings are encrypted on this phone with your PIN. Without it, they
                can&apos;t be read.
              </SettingsFact>
              <SettingsFact icon="clock" title={`Locks after ${lockMinutes} minute${lockMinutes === 1 ? '' : 's'} away`}>
                If you leave the app for {lockMinutes} minute{lockMinutes === 1 ? '' : 's'}, it locks. Quick exit locks it
                straight away.
              </SettingsFact>
            </div>
            <button type="button" className="ui-pill-btn ui-pill-btn--quiet st-lock-btn" onClick={handleLockNow}>
              <Icon name="lock" size={15} /> Lock now
            </button>

            <div className="st-subsection">
              <h3>Profile visibility</h3>
              <p className="st-text">
                There is no public profile. Other users never see your profile. Counsellors see only your nickname, never
                your email. You don&apos;t need to use your real name.
              </p>
            </div>

            <div className="st-subsection">
              <h3>Data sharing</h3>
              <ul className="st-list">
                <li>
                  <strong>Journal and course progress</strong> never leave this phone.
                </li>
                <li>
                  <strong>Nickname and email</strong> are sent to the service when you save your profile. Your email is
                  used only for updates you turn on.
                </li>
                <li>
                  <strong>Reports</strong> are sent only after you confirm a screen listing exactly what will be shared.
                  You can withdraw a report at any time.
                </li>
                <li>
                  <strong>Counselling chats</strong> go through the service so a counsellor can reply. Audio calls connect
                  directly between phones.
                </li>
              </ul>
              {!isSupporter && (
                <Link href={ROUTES.REPORTING_STATUS} className="ui-link">
                  See or withdraw your reports <Icon name="arrow-right" size={14} />
                </Link>
              )}
            </div>
          </SettingsSection>

          <SettingsSection
            id="communication"
            icon="bell"
            title="Communication"
            description="How the app speaks to you and nudges you."
          >
            <Switch
              icon={<Icon name="bell" size={17} />}
              label="Gentle reminders"
              description="Occasional nudges for your next step, always with neutral wording such as “You have a new note”. Reminders aren't sent in this version yet. Your choice is saved for when they are."
              checked={form.reminders}
              onChange={(reminders) => change({ reminders })}
            />
            <div className="st-divider" />
            <div className="st-field">
              <Select
                label={t('settings.langLabel')}
                hint={t('settings.langHint')}
                value={form.language}
                onChange={(e) => change({ language: e.target.value as Lang })}
              >
                {LANGUAGES.map((l) => (
                  <option key={l.code} value={l.code}>
                    {l.label}
                  </option>
                ))}
              </Select>
            </div>
            {!isSupporter && (
              <>
                <div className="st-divider" />
                <Link href={ROUTES.ONBOARDING.PATH} className="st-link-row">
                  <span className="ui-row-icon">
                    <Icon name="leaf" size={17} />
                  </span>
                  <span className="st-link-row-text">
                    <span className="st-link-row-title">Healing path</span>
                    <span className="st-link-row-sub">
                      Current: {profile.faithPath ? profile.faithPath[0].toUpperCase() + profile.faithPath.slice(1) : 'Not selected'}
                    </span>
                  </span>
                  <Icon name="chevron-right" size={18} />
                </Link>
              </>
            )}
          </SettingsSection>

          <SettingsSection
            id="accessibility"
            icon="eye"
            title="Accessibility"
            description="Make the app easier to read, hear and use."
          >
            <ChoiceGroup<TextSize>
              legend="Text size"
              icon={<Icon name="text-size" size={17} />}
              value={form.display.textSize}
              onChange={(textSize) => changeDisplay({ textSize })}
              options={[
                { value: 'default', label: 'Default', preview: <span style={{ fontSize: 18 }}>Aa</span> },
                { value: 'large', label: 'Large', preview: <span style={{ fontSize: 22 }}>Aa</span> },
                { value: 'xlarge', label: 'Extra large', preview: <span style={{ fontSize: 26 }}>Aa</span> },
              ]}
            />
            <div className="st-divider" />
            <ChoiceGroup<ContrastMode>
              legend="Contrast"
              icon={<Icon name="contrast" size={17} />}
              value={form.display.contrast}
              onChange={(contrast) => changeDisplay({ contrast })}
              options={[
                { value: 'standard', label: 'Standard', hint: 'Soft, calm colours' },
                { value: 'high', label: 'High contrast', hint: 'Darker text and borders, stronger focus outline' },
              ]}
            />
            <div className="st-divider" />
            <ChoiceGroup<MotionMode>
              legend="Motion"
              icon={<Icon name="motion" size={17} />}
              value={form.display.motion}
              onChange={(motion) => changeDisplay({ motion })}
              options={[
                { value: 'system', label: 'Follow my phone', hint: 'Uses your device’s reduce-motion setting' },
                { value: 'reduce', label: 'Reduce motion', hint: 'Turns off animations and smooth scrolling' },
              ]}
            />
            <div className="st-divider" />
            <Switch
              icon={<Icon name="file" size={17} />}
              label="Underline links"
              description="Makes links easy to spot without relying on colour."
              checked={form.display.underlineLinks}
              onChange={(underlineLinks) => changeDisplay({ underlineLinks })}
            />
            <div className="st-divider" />
            <Switch
              icon={<Icon name="volume" size={17} />}
              label="Voice mode"
              description="Reads each new screen's title aloud. For people who prefer listening or use a screen reader."
              checked={form.voice}
              onChange={(voice) => change({ voice })}
            />

            <div
              className={`st-preview ${form.display.contrast === 'high' ? 'is-high' : ''} ${form.display.underlineLinks ? 'is-underlined' : ''}`}
              aria-label="Preview of your text settings"
              role="group"
            >
              <p className="st-preview-label">Preview</p>
              <p style={previewStyle} className="st-preview-text">
                Take today one step at a time. <span className="st-preview-link">Open your next lesson</span>
              </p>
            </div>
          </SettingsSection>

          <SettingsSection
            id="data"
            icon="lock"
            title="Your data on this phone"
            description="Delete saved progress. This can't be undone."
          >
            <div className="st-data-rows">
              <div className="st-data-row">
                <div>
                  <p className="st-fact-title">Course progress</p>
                  <p className="st-fact-body">Started courses, completed lessons and recent activity.</p>
                </div>
                <button type="button" className="ui-pill-btn ui-pill-btn--quiet st-clear-btn" onClick={() => setClearTarget('learning')}>
                  <Icon name="trash" size={15} /> Clear
                </button>
              </div>
              <div className="st-data-row">
                <div>
                  <p className="st-fact-title">Supporter guide progress</p>
                  <p className="st-fact-body">Which supporter modules you have read.</p>
                </div>
                <button type="button" className="ui-pill-btn ui-pill-btn--quiet st-clear-btn" onClick={() => setClearTarget('supporter')}>
                  <Icon name="trash" size={15} /> Clear
                </button>
              </div>
            </div>
          </SettingsSection>

          <div
            role="status"
            aria-live="polite"
            className={feedback ? `st-feedback st-feedback--${feedback.tone}` : 'visually-hidden'}
          >
            {feedback && (
              <>
                <Icon name={feedback.tone === 'ok' ? 'check' : 'alert'} size={16} />
                <span>{feedback.text}</span>
              </>
            )}
          </div>

          <AlertBanner tone="info" title="What these settings do">
            Communication, accessibility and data settings change how the app works on this phone only. Only your
            profile (nickname and email) is sent to the service. None of these settings replace the built-in
            protections above.
          </AlertBanner>
        </div>
      </div>

      <div className={`st-savebar ${dirty ? 'is-visible' : ''}`} aria-hidden={!dirty}>
        <span className="st-savebar-text">You have unsaved changes</span>
        <div className="st-savebar-actions">
          <button type="button" className="ui-pill-btn ui-pill-btn--quiet" onClick={handleCancel} disabled={!dirty || saving} tabIndex={dirty ? 0 : -1}>
            Cancel
          </button>
          <button type="button" className="ui-pill-btn" onClick={handleSave} disabled={!dirty || saving} tabIndex={dirty ? 0 : -1}>
            {saving ? 'Saving…' : 'Save changes'}
          </button>
        </div>
      </div>

      <Modal open={clearTarget !== null} title={clearTarget ? CLEAR_COPY[clearTarget].title : ''} onClose={() => setClearTarget(null)}>
        <p className="ui-muted" style={{ marginBottom: 16 }}>
          {clearTarget ? CLEAR_COPY[clearTarget].body : ''}
        </p>
        <div className="row" style={{ justifyContent: 'flex-end' }}>
          <button type="button" className="ui-pill-btn ui-pill-btn--quiet" onClick={() => setClearTarget(null)}>
            Keep it
          </button>
          <button type="button" className="ui-pill-btn st-danger-btn" onClick={handleClear}>
            Clear
          </button>
        </div>
      </Modal>
    </main>
  )
}
