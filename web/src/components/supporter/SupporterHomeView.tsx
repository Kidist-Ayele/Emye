'use client'

import { useState } from 'react'
import Link from 'next/link'
import { ROUTES } from '@/constants/routes'
import { SUPPORTER_GUIDES, type SupporterGuideId } from '@/data/supporterGuides'
import './SupporterHomeView.css'

function ArrowRightIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

function GuideIcon({ id }: { id: SupporterGuideId }) {
  switch (id) {
    case 'listen':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 8.5a6.5 6.5 0 1 1 13 0c0 6-6 6-6 10a3.5 3.5 0 1 1-7 0" />
          <path d="M15 8.5a2.5 2.5 0 0 0-5 0v1a2 2 0 1 1 0 4" />
        </svg>
      )
    case 'avoid':
      return (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M21 15a2 2 0 0 1-2 2H7l-4 4V5a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2z" />
        </svg>
      )
    case 'care':
      return (
        <svg width="19" height="19" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <rect x="3" y="7" width="18" height="13" rx="2" />
          <path d="M8 7V5a2 2 0 0 1 2-2h4a2 2 0 0 1 2 2v2" />
          <path d="M12 11v5M9.5 13.5h5" />
        </svg>
      )
    case 'steady':
      return (
        <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <circle cx="12" cy="5.5" r="2" fill="currentColor" stroke="none" />
          <path d="M12 9.5v4.5" />
          <path d="M8 12.5c1.2-1.5 2.5-2 4-2s2.8.5 4 2" />
          <path d="M6.5 17.5c1.8-1 3.6-1.5 5.5-1.5s3.7.5 5.5 1.5" />
          <path d="M8 19.5c1.5-.8 2.8-1 4-1s2.5.2 4 1" />
        </svg>
      )
  }
}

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
  const [heroImgFailed, setHeroImgFailed] = useState(false)

  const read = new Set(progress.readModuleIds)
  const readCount = modules.filter((m) => read.has(m.id)).length
  const pct = Math.round((readCount / modules.length) * 100)
  const nextModule = modules.find((m) => !read.has(m.id))
  const loading = status === 'loading'

  return (
    <main id="main-content" className="supporter-page" aria-label="How to support someone you love">
      <section className="supporter-hero" aria-label="How to support someone you love">
        {!heroImgFailed && (
          <img
            src="/images/supporter/supporter-hero.jpg"
            alt=""
            aria-hidden="true"
            className="supporter-hero-bg"
            onError={() => setHeroImgFailed(true)}
          />
        )}

        <div className="supporter-hero-copy">
          <h1 className="supporter-hero-title" tabIndex={-1}>
            How to support
            <br />
            someone you love
          </h1>

          <p className="supporter-hero-sub">
            Practical guidance for parents, friends, and community members. This app never contacts a survivor&apos;s family.
          </p>

          <span className="supporter-hero-accent" aria-hidden="true" />
        </div>
      </section>

      <section className="supporter-section" aria-label="Core Guidance">
        <div className="supporter-section-head">
          <h2 className="supporter-section-title">Core Guidance</h2>
          <span className="supporter-section-count">{SUPPORTER_GUIDES.length} practical guides</span>
        </div>

        <div className="supporter-cards-grid">
          {SUPPORTER_GUIDES.map((guide) => (
            <Link
              key={guide.id}
              href={`${ROUTES.SUPPORTER}/${guide.id}`}
              className="supporter-guide-card"
              aria-label={`${guide.title} — ${guide.readTime}`}
            >
              <div>
                <div className="supporter-card-top">
                  <span
                    className={`supporter-card-icon ${guide.tone === 'blush' ? 'is-blush' : 'is-sage'}`}
                    aria-hidden="true"
                  >
                    <GuideIcon id={guide.id} />
                  </span>
                  <span className="supporter-card-readtime">{guide.readTime}</span>
                </div>

                <h3 className="supporter-card-title">{guide.title}</h3>
                <p className="supporter-card-summary">{guide.summary}</p>
                <p className="supporter-card-desc">{guide.description}</p>
              </div>

              <div className="supporter-card-footer">
                <span>Read guide</span>
                <ArrowRightIcon />
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
