'use client'

import Link from 'next/link'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { useSupporterProgress } from '@/hooks/useSupporterProgress'
import { supporterService } from '@/services/supporter.service'
import { AlertBanner, Disclosure, Icon, Skeleton } from '@/components/ui'
import './Supporter.css'

const ROLE_CARDS = [
  {
    icon: 'heart' as const,
    tone: 'sage',
    title: 'Listen and believe',
    body: 'A calm, believing first response is one of the strongest supports for healing.',
  },
  {
    icon: 'shield' as const,
    tone: 'rose',
    title: 'Protect her privacy',
    body: 'What she shares stays with you. You never need to tell anyone else her story.',
  },
  {
    icon: 'users' as const,
    tone: 'sand',
    title: 'Support her choices',
    body: 'Offer information and practical help. She decides about care and reporting.',
  },
]

function GuideIllustration() {
  return (
    <svg viewBox="0 0 220 160" className="sg-illustration" role="img" aria-label="Two leaves growing from one stem">
      <circle cx="110" cy="80" r="74" fill="#cbd3ca" />
      <circle cx="150" cy="58" r="30" fill="#dfd0ca" opacity="0.85" />
      <path d="M110 140C110 110 108 88 100 62" stroke="#123325" strokeWidth="3" fill="none" strokeLinecap="round" />
      <path d="M104 92C80 92 62 78 58 56c24 0 42 14 46 36Z" fill="#123325" opacity="0.85" />
      <path d="M108 76c6-24 26-38 50-36-4 24-24 38-50 36Z" fill="#2f5a46" opacity="0.9" />
      <path d="M104 92C88 84 76 72 66 60M108 76c14-10 28-20 40-30" stroke="#e9e7e1" strokeWidth="1.6" fill="none" />
    </svg>
  )
}

export function SupporterHomeView() {
  const modules = supporterService.getModules()
  const faq = supporterService.getFaq()
  const workflow = supporterService.getWorkflow()
  const duties = supporterService.getResponsibilities()
  const { progress, status } = useSupporterProgress()
  const { profile } = useProfile()

  const read = new Set(progress.readModuleIds)
  const readCount = modules.filter((m) => read.has(m.id)).length
  const pct = Math.round((readCount / modules.length) * 100)
  const nextModule = modules.find((m) => !read.has(m.id))
  const loading = status === 'loading'

  return (
    <main id="main-content" className="ui-page sg-page" aria-labelledby="sg-title">
      <section className="sg-hero">
        <div className="sg-hero-text">
          <p className="ui-eyebrow">{profile.nickname ? `Welcome, ${profile.nickname} · Supporter guide` : 'Supporter guide'}</p>
          <h1 id="sg-title" tabIndex={-1}>
            How to support someone you care about
          </h1>
          <p className="ui-lede">
            For parents, partners, friends and community members. Four short modules on listening, what to avoid,
            getting care and looking after yourself. They work offline and can be read aloud.
          </p>
          <div className="sg-hero-actions">
            <Link href={`${ROUTES.SUPPORTER}/${nextModule?.id ?? modules[0].id}`} className="ui-pill-btn">
              {readCount === 0 ? 'Start with module 1' : nextModule ? `Continue: module ${nextModule.order}` : 'Review module 1'}
              <Icon name="arrow-right" size={15} />
            </Link>
            <a href="#sg-faq" className="ui-pill-btn ui-pill-btn--quiet">
              Common questions
            </a>
          </div>
        </div>
        <GuideIllustration />
      </section>

      <AlertBanner tone="privacy" title="This guide never asks about her">
        It never collects her name or story, sends her messages, or contacts her family. Your reading progress stays on
        this phone.
      </AlertBanner>

      <nav aria-label="On this page" className="sg-toc">
        <a href="#sg-role">Your role</a>
        <a href="#sg-modules">Modules</a>
        <a href="#sg-duties">Do &amp; don&apos;t</a>
        <a href="#sg-how">How it works</a>
        <a href="#sg-faq">Questions</a>
      </nav>

      <section id="sg-role" className="ui-section sg-anchor" aria-labelledby="sg-role-title">
        <div className="ui-section-head">
          <div>
            <h2 id="sg-role-title">Your role as a supporter</h2>
            <p>You don&apos;t need to be an expert. Being steady and kind is what helps.</p>
          </div>
        </div>
        <div className="sg-role-grid">
          {ROLE_CARDS.map((c) => (
            <article key={c.title} className={`sg-role-card sg-role-card--${c.tone}`}>
              <span className="sg-role-icon">
                <Icon name={c.icon} size={19} />
              </span>
              <h3>{c.title}</h3>
              <p>{c.body}</p>
            </article>
          ))}
        </div>
      </section>

      <section id="sg-modules" className="ui-section sg-anchor" aria-labelledby="sg-modules-title">
        <div className="ui-section-head">
          <div>
            <h2 id="sg-modules-title">The four modules</h2>
            <p>About five minutes each. Read them in order or pick what you need.</p>
          </div>
          <div className="sg-progress" aria-live="polite">
            {loading ? (
              <Skeleton width={160} height={14} />
            ) : (
              <>
                <span className="sg-progress-text">
                  {readCount} of {modules.length} read
                </span>
                <span
                  className="ui-bar sg-progress-bar"
                  role="progressbar"
                  aria-label="Supporter guide progress"
                  aria-valuenow={pct}
                  aria-valuemin={0}
                  aria-valuemax={100}
                >
                  <span style={{ width: `${pct}%` }} />
                </span>
              </>
            )}
          </div>
        </div>
        <ol className="sg-modules" role="list">
          {modules.map((m) => {
            const isRead = read.has(m.id)
            return (
              <li key={m.id}>
                <Link href={`${ROUTES.SUPPORTER}/${m.id}`} className={`sg-module-card ${isRead ? 'is-read' : ''}`}>
                  <span className="sg-module-num" aria-hidden="true">
                    {isRead ? <Icon name="check" size={16} /> : m.order}
                  </span>
                  <span className="sg-module-text">
                    <span className="sg-module-title">
                      <span className="visually-hidden">Module {m.order}: </span>
                      {m.title}
                    </span>
                    <span className="sg-module-summary">{m.summary}</span>
                    <span className="ui-meta-row">
                      <span>
                        <Icon name="clock" size={14} /> {m.minutes} min
                      </span>
                      <span>
                        <Icon name="volume" size={14} /> Listen available
                      </span>
                      {isRead && <span className="sg-read-tag">Read</span>}
                    </span>
                  </span>
                  <Icon name="chevron-right" size={18} className="sg-module-chevron" />
                </Link>
              </li>
            )
          })}
        </ol>
      </section>

      <section id="sg-duties" className="ui-section sg-anchor" aria-labelledby="sg-duties-title">
        <div className="ui-section-head">
          <div>
            <h2 id="sg-duties-title">What supporters do, and don&apos;t do</h2>
            <p>Clear expectations protect her, and you.</p>
          </div>
        </div>
        <div className="sg-duties">
          <div className="ui-panel ui-panel--plain sg-duty sg-duty--do">
            <h3>
              <Icon name="check" size={17} /> Do
            </h3>
            <ul>
              {duties.do.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
          <div className="ui-panel ui-panel--plain sg-duty sg-duty--dont">
            <h3>
              <Icon name="close" size={17} /> Don&apos;t
            </h3>
            <ul>
              {duties.dont.map((d) => (
                <li key={d}>{d}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section id="sg-how" className="ui-section sg-anchor" aria-labelledby="sg-how-title">
        <div className="ui-section-head">
          <div>
            <h2 id="sg-how-title">How the supporter guide works</h2>
            <p>What you can do in the app, step by step.</p>
          </div>
        </div>
        <ol className="sg-steps" role="list">
          {workflow.map((s, i) => (
            <li key={s.id} className={`sg-step ${s.id === 'danger' ? 'sg-step--urgent' : ''}`}>
              <span className="sg-step-num" aria-hidden="true">
                {i + 1}
              </span>
              <div>
                <h3>{s.title}</h3>
                <p>{s.body}</p>
                {s.href && (
                  <Link href={s.href} className="ui-link">
                    {s.linkLabel} <Icon name="arrow-right" size={14} />
                  </Link>
                )}
              </div>
            </li>
          ))}
        </ol>
      </section>

      <section id="sg-faq" className="ui-section sg-anchor" aria-labelledby="sg-faq-title">
        <div className="ui-section-head">
          <div>
            <h2 id="sg-faq-title">Common questions</h2>
          </div>
        </div>
        <div>
          {faq.map((f) => (
            <Disclosure key={f.id} summary={f.question}>
              <p>{f.answer}</p>
            </Disclosure>
          ))}
        </div>
      </section>

      <section className="sg-help" aria-labelledby="sg-help-title">
        <div>
          <h2 id="sg-help-title">Is someone in danger right now?</h2>
          <p>Emergency and hotline contacts are on the Safety page, even offline.</p>
        </div>
        <Link href={ROUTES.SAFETY} className="ui-pill-btn sg-help-btn">
          <Icon name="phone" size={16} /> Safety contacts
        </Link>
      </section>
    </main>
  )
}
