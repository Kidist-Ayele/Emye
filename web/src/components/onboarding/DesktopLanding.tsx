'use client'

import { useEffect, useState, type ReactNode } from 'react'
import { useProfile } from '@/contexts/LanguageContext'
import { speakText, stopSpeaking } from '@/hooks/useAudio'
import { EMERGENCY_CONTACTS } from '@/services/safety.service'
import { LanguageSelector } from '@/components/shared/LanguageSelector'
import { SeneBelMark } from '@/components/shared/Logo'
import './DesktopLanding.css'

type PillarCard = {
  title: string
  description: string
  icon: ReactNode
}

function LeafOutlineIcon({ size = 20 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 19c8 0 14-5.5 14-14-8.5 0-14 6-14 14Z" />
      <path d="M5 19c3.5-3.5 7-7 10.5-10.5" />
    </svg>
  )
}

function LotusIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20c4.5-2.6 7-6.4 7-10.5-2.6.4-4.7 1.8-7 4.2-2.3-2.4-4.4-3.8-7-4.2 0 4.1 2.5 7.9 7 10.5Z" />
      <path d="M12 13.7c1.6-2.4 2-5.1 0-8.2-2 3.1-1.6 5.8 0 8.2Z" />
    </svg>
  )
}

function ShieldCheckIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 3 5 6v5.5c0 4.6 3 8.8 7 9.9 4-1.1 7-5.3 7-9.9V6l-7-3Z" />
      <path d="m9.5 12.2 1.8 1.8 3.4-3.6" />
    </svg>
  )
}

function ShieldLockIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" aria-hidden="true">
      <path d="M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.8L12 2.5Z" fill="#123325" />
      <rect x="9" y="11" width="6" height="5" rx="1" fill="#ffffff" />
      <path d="M10.3 11V9.5a1.7 1.7 0 0 1 3.4 0V11" stroke="#ffffff" strokeWidth="1.5" strokeLinecap="round" />
    </svg>
  )
}

function LockIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function JournalCardIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 3.5v17" />
      <path d="M12.5 8.5h3.5" />
    </svg>
  )
}

function HeadsetIcon({ size = 17 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 13a7.5 7.5 0 0 1 15 0" />
      <rect x="4" y="12.5" width="3.5" height="5.5" rx="1.5" />
      <rect x="16.5" y="12.5" width="3.5" height="5.5" rx="1.5" />
      <path d="M18 18c0 1.6-1.4 2.5-3.5 2.5H12" />
    </svg>
  )
}

function GradCapIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="m3 10 9-4 9 4-9 4-9-4Z" />
      <path d="M7 12v4.5c0 1.5 2.2 2.5 5 2.5s5-1 5-2.5V12" />
      <path d="M21 10v5" />
    </svg>
  )
}

function UsersIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a3.5 3.5 0 0 1 0 6.75" />
    </svg>
  )
}

function HeartIcon() {
  return (
    <svg width="14" height="14" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 20.5s-7.5-4.7-9.5-9.2C.9 7.6 3.5 4 7.2 4c2.1 0 3.8 1.1 4.8 2.6C13 5.1 14.7 4 16.8 4c3.7 0 6.3 3.6 4.7 7.3-2 4.5-9.5 9.2-9.5 9.2Z" />
    </svg>
  )
}

function VolumeIcon({ active }: { active: boolean }) {
  return active ? (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <rect x="6" y="6" width="12" height="12" rx="2" />
    </svg>
  ) : (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M11 5 6 9H3v6h3l5 4V5Z" />
      <path d="M15.5 8.5a5 5 0 0 1 0 7" />
      <path d="M18.5 6a8.5 8.5 0 0 1 0 12" />
    </svg>
  )
}

function CheckCircleIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="9" />
      <path d="m8.8 12.3 2.2 2.2 4.4-4.6" />
    </svg>
  )
}

function ArrowRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

const SAFE_SPACE_CARDS: PillarCard[] = [
  {
    title: 'Guided Healing Paths',
    description: 'Step-by-step support for your recovery.',
    icon: <LeafOutlineIcon size={20} />,
  },
  {
    title: 'Private Journal',
    description: 'Express your thoughts in a secure space.',
    icon: <JournalCardIcon />,
  },
  {
    title: 'Verified Support',
    description: 'Connect with trained professionals.',
    icon: <UsersIcon size={20} />,
  },
  {
    title: 'Build Your Future',
    description: 'Gain tools for long-term wellbeing.',
    icon: <ShieldLockIcon />,
  },
]

const HOW_STEPS = [
  {
    step: 'Step one',
    title: 'Sign up anonymously',
    description:
      'Begin immediately without creating an account or sharing personal details. Switch to disguise mode anytime.',
  },
  {
    step: 'Step two',
    title: 'Heal at your own pace',
    description:
      'Read or listen to guided lessons—psychological or optional faith-based—and save them for offline use.',
  },
  {
    step: 'Step three',
    title: 'Connect when you are ready',
    description:
      'Reach verified counsellors by text or audio when online, or explore skills for your future.',
  },
]

export function DesktopLanding({ onEnterPin }: { onEnterPin: () => void }) {
  const { profile } = useProfile()
  const [listening, setListening] = useState(false)
  const [showEmergency, setShowEmergency] = useState(false)

  useEffect(() => {
    return () => stopSpeaking()
  }, [])

  function handleListenToggle() {
    if (listening) {
      stopSpeaking()
      setListening(false)
      return
    }
    setListening(true)
    speakText(
      'Your story matters. Your healing does too. ኀላዊ offers trauma-informed healing lessons, a private journal, and verified multilingual counsellors, all in one secure space.',
      profile.language,
    )
    window.setTimeout(() => setListening(false), 7500)
  }

  return (
    <div className="sb-landing">
      <header className="ld-header">
        <div className="ld-header-inner">
          <a href="#top" className="ld-brand">
            <span className="ld-brand-mark">
              <SeneBelMark size={32} />
            </span>
            <span>
              <span className="ld-brand-title">ኀላዊ </span>
              <span className="ld-brand-sub">Heal • Grow • Thrive</span>
            </span>
          </a>

          <nav className="ld-nav" aria-label="Landing navigation">
            <a href="#how-it-works">Healing Paths</a>
            <a href="#support-sections">Support</a>
            <a href="#privacy">Privacy</a>
          </nav>

          <div className="ld-header-actions">
            <LanguageSelector id="landing-lang-select" />
            <span className="ld-action-divider" aria-hidden="true" />
            <button
              type="button"
              className={`ld-pill-outline ${listening ? 'is-active' : ''}`}
              aria-pressed={listening}
              onClick={handleListenToggle}
            >
              <VolumeIcon active={listening} />
              <span>{listening ? 'Stop' : 'Listen'}</span>
            </button>
            <button type="button" className="ld-pill-primary" onClick={onEnterPin}>
              <span>Sign Up</span>
            </button>
          </div>
        </div>
      </header>

      <div id="top" className="ld-hero-stage">
        <svg
          viewBox="0 0 1440 560"
          preserveAspectRatio="none"
          className="ld-hero-bg-waves"
          aria-hidden="true"
        >
          <path
            d="M0,120 C360,20 720,210 1120,120 C1280,84 1380,68 1440,76 L1440,0 L0,0 Z"
            fill="#efede4"
          />
          <path
            d="M0,360 C340,280 680,430 1040,340 C1240,290 1370,280 1440,300 L1440,560 L0,560 Z"
            fill="#eceae0"
            fillOpacity="0.6"
          />
        </svg>

        <section className="ld-hero" aria-label="Welcome to SeneBel">
          <div className="ld-hero-copy">
            <h1 className="ld-hero-title">
              Your story matters.
              <br />
              Your healing does too.
            </h1>

            <p className="ld-hero-sub">
              ኀላዊ offers trauma-informed healing lessons, a private journal, and verified multilingual
              counsellors — all in one secure space.
            </p>

            <div className="ld-hero-cta-row">
              <button type="button" className="ld-pill-primary ld-cta-main" onClick={onEnterPin}>
                <span>Sign Up Free</span>
                <ArrowRightIcon />
              </button>
              <a href="#support-sections" className="ld-pill-outline ld-cta-secondary">
                <HeadsetIcon size={16} />
                <span>Explore Support</span>
              </a>
            </div>

            <div className="ld-trust-row">
              <span className="ld-trust-item">
                <LockIcon size={14} />
                <span>Private &amp; Secure</span>
              </span>
              <span className="ld-trust-item">
                <HeartIcon />
                <span>Always Supportive</span>
              </span>
              <span className="ld-trust-item">
                <UsersIcon size={14} />
                <span>For Your Wellbeing</span>
              </span>
            </div>
          </div>
        </section>

        <img
          src="/images/landing/hero-sunrise.jpg"
          alt="Double-exposure portrait of an Ethiopian woman looking peacefully toward a warm rising sun over misty green hills and an acacia tree"
          className="ld-hero-art"
        />

        <svg
          viewBox="0 0 1440 155"
          preserveAspectRatio="none"
          className="ld-hero-wave"
          aria-hidden="true"
        >
          <path
            d="M0,128 C340,86 680,126 1020,76 C1220,46 1350,36 1440,42 L1440,155 L0,155 Z"
            fill="#4d6852"
            fillOpacity="0.28"
          />
          <path
            d="M0,140 C440,132 860,82 1440,14 L1440,155 L0,155 Z"
            fill="#123325"
          />
        </svg>
      </div>

      <section id="what-inside" className="ld-pillars-wrap" aria-labelledby="inside-heading">
        <div className="ld-pillars-panel">
          <svg width="56" height="56" viewBox="0 0 64 64" fill="currentColor" className="ld-pillars-leaf-left" aria-hidden="true">
            <path d="M52 58C44 40 31 28 14 22c4 17 15 31 38 36Z" />
          </svg>
          <svg width="56" height="56" viewBox="0 0 64 64" fill="currentColor" className="ld-pillars-leaf-right" aria-hidden="true">
            <path d="M52 58C44 40 31 28 14 22c4 17 15 31 38 36Z" />
          </svg>
          <div className="ld-pillars-heading-row">
            <h2 id="inside-heading" className="ld-pillars-title">
              Your safe space, always with you
            </h2>
          </div>

          <div className="ld-features-grid">
            {SAFE_SPACE_CARDS.map((item) => (
              <article key={item.title} className="ld-feature-card">
                <span className="ld-feature-icon">{item.icon}</span>
                <div>
                  <h3 className="ld-feature-title">{item.title}</h3>
                  <p className="ld-feature-desc">{item.description}</p>
                </div>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="ld-how-band" aria-labelledby="how-heading">
        <div className="ld-section-inner">
          <h2 id="how-heading" className="ld-section-title">
            How ኀላዊ works
          </h2>
          <p className="ld-section-sub">
            Everything is designed so you stay in control, even on a shared phone or a slow internet connection.
          </p>

          <div className="ld-steps-grid">
            {HOW_STEPS.map((item) => (
              <article key={item.step} className="ld-step-card">
                <p className="ld-step-eyebrow">{item.step}</p>
                <h3 className="ld-step-title">{item.title}</h3>
                <p className="ld-step-desc">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="support-sections" className="ld-split-band--light" aria-label="Healing journey and private support">
        <div className="ld-split-row">
          <div className="ld-editorial-media">
            <img
              src="/images/landing/olive-linen.jpg"
              alt="Fresh green olive branches resting on a linen cloth over a wooden table by a sunlit window"
              className="ld-editorial-img"
            />
          </div>

          <div className="ld-pillar-pair">
            <div>
              <span className="ld-pillar-icon">
                <LotusIcon size={20} />
              </span>
              <h3 className="ld-pillar-title">Healing Journey</h3>
              <p className="ld-pillar-desc">
                Choose neutral, evidence-based psychological support or optional faith-based guidance (Orthodox,
                Protestant, Catholic, or Muslim). What happened is never your fault.
              </p>
              <button type="button" className="ld-pillar-link" onClick={onEnterPin}>
                <span>Explore healing paths</span>
                <ArrowRightIcon />
              </button>
            </div>

            <div>
              <span className="ld-pillar-icon">
                <LockIcon />
              </span>
              <h3 className="ld-pillar-title">Private Support</h3>
              <p className="ld-pillar-desc">
                Keep a PIN-locked journal stored only on your phone, and connect with verified counsellors via text
                chat or audio.
              </p>
              <button type="button" className="ld-pillar-link" onClick={onEnterPin}>
                <span>See support options</span>
                <ArrowRightIcon />
              </button>
            </div>
          </div>
        </div>
      </section>

      <section className="ld-split-band--stone" aria-label="Personal growth and supporter guide">
        <div className="ld-split-row ld-split-row--reverse">
          <div className="ld-pillar-pair">
            <div>
              <span className="ld-pillar-icon">
                <GradCapIcon />
              </span>
              <h3 className="ld-pillar-title">Personal Growth</h3>
              <p className="ld-pillar-desc">
                Build confidence and independence with practical, self-paced courses in safety, financial literacy,
                digital skills, and creative care—downloadable for offline study.
              </p>
              <button type="button" className="ld-pillar-link" onClick={onEnterPin}>
                <span>Browse courses</span>
                <ArrowRightIcon />
              </button>
            </div>

            <div>
              <span className="ld-pillar-icon">
                <UsersIcon />
              </span>
              <h3 className="ld-pillar-title">Supporter Guide</h3>
              <p className="ld-pillar-desc">
                A separate, practical guide for friends and family on what to say, what to avoid, and how to walk
                beside someone—completely isolated from any survivor&apos;s private data.
              </p>
              <button type="button" className="ld-pillar-link" onClick={onEnterPin}>
                <span>Open supporter guide</span>
                <ArrowRightIcon />
              </button>
            </div>
          </div>

          <div className="ld-editorial-media">
            <img
              src="/images/courses/digital-technology.jpg"
              alt="Warm sunlit workspace with laptop and plant"
              className="ld-editorial-img"
            />
          </div>
        </div>
      </section>

      <section className="ld-callout-band" aria-label="Offline and shared device safety">
        <div className="ld-callout-inner">
          <div className="ld-callout-left">
            <span className="ld-callout-icon">
              <CheckCircleIcon />
            </span>
            <div>
              <h3 className="ld-callout-title">Designed for shared phones and low connectivity</h3>
              <p className="ld-callout-desc">
                Saved lessons, audio guides, and your private journal work offline. Live counselling and urgent support
                connections require internet access. Browser titles and notifications never show sensitive details.
              </p>
            </div>
          </div>

          <button
            type="button"
            className="ld-support-btn"
            aria-expanded={showEmergency}
            onClick={() => setShowEmergency((v) => !v)}
          >
            <ShieldCheckIcon />
            <span>Safety &amp; urgent support</span>
          </button>
        </div>

        {showEmergency && (
          <div className="ld-crisis-panel" role="region" aria-label="Emergency support contacts">
            <div className="ld-crisis-box">
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: 12 }}>
                <strong style={{ fontSize: 14, color: '#1b201c' }}>
                  Human support &amp; emergency numbers (available offline)
                </strong>
                <button
                  type="button"
                  className="ld-pill-outline"
                  style={{ minHeight: 30, fontSize: 12 }}
                  onClick={() => setShowEmergency(false)}
                >
                  Close
                </button>
              </div>
              <div className="ld-crisis-list">
                {EMERGENCY_CONTACTS.map((c) => (
                  <div key={c.label + c.number} className="ld-crisis-item">
                    <div>
                      <strong style={{ display: 'block' }}>{c.label}</strong>
                      <span style={{ fontSize: 12, color: '#5e625c' }}>{c.note}</span>
                    </div>
                    <strong style={{ fontFamily: 'monospace', fontSize: 15 }}>{c.number}</strong>
                  </div>
                ))}
              </div>
            </div>
          </div>
        )}
      </section>

      <footer id="privacy" className="ld-footer">
        <div className="ld-footer-grid">
          <div>
            <h2 className="ld-footer-brand">ኀላዊ</h2>
            <p className="ld-footer-desc">
              A calm, private healing and empowerment platform for Ethiopian women aged 18–25 and those who support
              them.
            </p>
          </div>

          <div>
            <h3 className="ld-footer-col-title">Support</h3>
            <ul className="ld-footer-links">
              <li>
                <button type="button" onClick={onEnterPin}>
                  Healing journey
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterPin}>
                  Private journal
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterPin}>
                  Counsellors
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="ld-footer-col-title">Options &amp; Growth</h3>
            <ul className="ld-footer-links">
              <li>
                <button type="button" onClick={onEnterPin}>
                  Know your options
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterPin}>
                  Build your future
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterPin}>
                  Supporter guide
                </button>
              </li>
            </ul>
          </div>

          <div>
            <h3 className="ld-footer-col-title">Safety &amp; Privacy</h3>
            <ul className="ld-footer-links">
              <li>
                <button type="button" onClick={() => setShowEmergency(true)}>
                  Urgent safety support
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterPin}>
                  Privacy &amp; disguise mode
                </button>
              </li>
              <li>
                <button type="button" onClick={onEnterPin}>
                  Voice accessibility
                </button>
              </li>
            </ul>
          </div>
        </div>
      </footer>
    </div>
  )
}
