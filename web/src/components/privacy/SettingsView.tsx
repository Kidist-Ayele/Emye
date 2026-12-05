'use client'

import { LANGUAGES } from '@/constants/languages'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import type { Lang } from '@/types/user.types'
import { VoiceToggle } from '@/components/accessibility/VoiceToggle'
import { PageContainer } from '@/components/layout'
import { AlertBanner, Card, LinkButton, Select } from '@/components/ui'

export function SettingsView() {
  const { profile, update } = useProfile()

  return (
    <PageContainer
      narrow
      backTo={ROUTES.DASHBOARD}
      backLabel="Back to dashboard"
      eyebrow="Privacy & Accessibility"
      title="Settings"
      subtitle="Manage voice mode for blind and non-reading support, language preferences, reminders, and your healing path."
      listenText="Privacy and accessibility settings. Toggle voice mode, choose language, or change your healing path."
    >
      <Card className="stack">
        <h2>Voice &amp; screen reader accessibility</h2>
        <p className="muted" style={{ fontSize: '0.875rem' }}>
          When voice mode is on, new screens are announced aloud and every control includes spoken-friendly labels.
        </p>
        <VoiceToggle />
      </Card>

      <Card className="stack">
        <Select
          label="Language"
          hint="Available in English, አማርኛ, Afaan Oromoo, and ትግርኛ."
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

      <Card to={ROUTES.ONBOARDING.PATH} label="Change healing path">
        <strong style={{ display: 'block', marginBottom: 4 }}>Change healing path</strong>
        <span className="muted" style={{ fontSize: '0.875rem' }}>
          Current: {profile.faithPath ?? 'Not selected'}
        </span>
      </Card>

      <AlertBanner tone="privacy" title="Disguise & zero-trace protection">
        Your app icon and browser tab always show “Notes”. The app locks automatically after 1 minute in the background, or immediately when you tap Quick exit.
      </AlertBanner>

      <LinkButton href={ROUTES.DASHBOARD} variant="secondary" block>
        Return to dashboard
      </LinkButton>
    </PageContainer>
  )
}
