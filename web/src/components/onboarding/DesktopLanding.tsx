'use client'

import { useState, type ReactNode } from 'react'
import { EMERGENCY_CONTACTS } from '@/services/safety.service'
import { LanguageSelector } from '@/components/shared/LanguageSelector'
import './DesktopLanding.css'

type InsideFeature = {
  title: string
  description: string
  tone: 'sage' | 'rose'
  icon: ReactNode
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

function LockIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="11" width="14" height="10" rx="2" />
      <path d="M8 11V7a4 4 0 0 1 8 0v4" />
    </svg>
  )
}

function HeadsetIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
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

function UsersIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M16 21v-2a4 4 0 0 0-4-4H6a4 4 0 0 0-4 4v2" />
      <circle cx="9" cy="7" r="3.5" />
      <path d="M22 21v-2a4 4 0 0 0-3-3.87" />
      <path d="M16 3.13a3.5 3.5 0 0 1 0 6.75" />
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

const INSIDE_FEATURES: InsideFeature[] = [
  {
    title: 'Guided Healing Paths',
    description: 'Faith-based and psychological recovery modules at your own pace.',
    tone: 'sage',
    icon: <LotusIcon />,
  },
  {
    title: 'Private Journal',
    description: 'Encrypted, device-only reflection space with gentle prompts.',
    tone: 'rose',
    icon: <LockIcon />,
  },
  {
    title: 'Verified Support',
    description: 'Multilingual counsellors and religious support via chat or audio call.',
    tone: 'sage',
    icon: <HeadsetIcon />,
  },
  {
    title: 'Build Your Future',
    description: 'Practical courses in safety, finance, digital skills, and creative care.',
    tone: 'sage',
    icon: <GradCapIcon />,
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
  const [showEmergency, setShowEmergency] = useState(false)

  return (
    <div className="sb-landing">
      <header className="ld-header">
        <div className="ld-header-inner">
          <a href="#top" className="ld-brand">
            <span className="ld-brand-badge">
              <LotusIcon size={20} />
            </span>
            <span>
              <span className="ld-brand-title">SeneBel</span>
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
            <button type="button" className="ld-pill-primary" onClick={onEnterPin}>
              <span>Sign Up</span>
            </button>
          </div>
        </div>
      </header>

      <section id="top" className="ld-hero" aria-label="Welcome to SeneBel">
        <div className="ld-hero-copy">
          <h1 className="ld-hero-title">Your safe space to heal.</h1>
          <p className="ld-hero-sub">
            SeneBel offers trauma-informed healing lessons, a locked private journal, and verified multilingual
            counsellors with zero 
            sign-up required.
          </p>

          <div className="ld-hero-cta-row">
            <button type="button" className="ld-pill-primary ld-cta-main" onClick={onEnterPin}>
              <span>Sign Up</span>
              <ArrowRightIcon />
            </button>
            <a href="#how-it-works" className="ld-pill-outline ld-cta-secondary">
              Explore Support
            </a>
          </div>

          <p className="ld-languages">
            Available in:
            <strong>Amharic • Afaan Oromoo • Tigrinya • English</strong>
          </p>
        </div>

        <div className="ld-hero-media">
          <img
            src="/images/healing/healing-path.jpg"
            alt="Woman wrapped in a deep green shawl looking toward warm hills at sunrise"
            className="ld-hero-img"
          />
        </div>
      </section>

      <section id="what-inside" className="ld-inside-band" aria-labelledby="inside-heading">
        <div className="ld-section-inner">
          <h2 id="inside-heading" className="ld-section-title">
            What you&apos;ll find inside
          </h2>
          <p className="ld-section-sub">
            Designed with survivors, counsellors, and community leaders for safety and dignity.
          </p>

          <div className="ld-features-grid">
            {INSIDE_FEATURES.map((item) => (
              <article key={item.title} className="ld-feature-card">
                <span className={`ld-feature-icon ld-feature-icon--${item.tone}`}>{item.icon}</span>
                <h3 className="ld-feature-title">{item.title}</h3>
                <p className="ld-feature-desc">{item.description}</p>
              </article>
            ))}
          </div>
        </div>
      </section>

      <section id="how-it-works" className="ld-how-band" aria-labelledby="how-heading">
        <div className="ld-section-inner">
          <h2 id="how-heading" className="ld-section-title">
            How SeneBel works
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
            <h2 className="ld-footer-brand">SeneBel</h2>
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
