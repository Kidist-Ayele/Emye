'use client'

import Link from 'next/link'
import { useEffect, type ReactNode } from 'react'
import { useRouter } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import './DashboardHome.css'

type SpaceTile = {
  href: string
  title: string
  description: string
  tone: 'sage' | 'rose'
  icon: ReactNode
}

type FutureTrack = {
  id: string
  href: string
  title: string
  coursesCount: string
  image: string
  alt: string
}

const HEALING_PROGRESS = 68

function LotusIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20c4.5-2.6 7-6.4 7-10.5-2.6.4-4.7 1.8-7 4.2-2.3-2.4-4.4-3.8-7-4.2 0 4.1 2.5 7.9 7 10.5Z" />
      <path d="M12 13.7c1.6-2.4 2-5.1 0-8.2-2 3.1-1.6 5.8 0 8.2Z" />
    </svg>
  )
}

function JournalIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 3.5v17" />
      <path d="M12.5 8.5h3.5" />
    </svg>
  )
}

function HeadsetIcon({ size = 19 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M4.5 13a7.5 7.5 0 0 1 15 0" />
      <rect x="4" y="12.5" width="3.5" height="5.5" rx="1.5" />
      <rect x="16.5" y="12.5" width="3.5" height="5.5" rx="1.5" />
      <path d="M18 18c0 1.6-1.4 2.5-3.5 2.5H12" />
    </svg>
  )
}

function ArrowRightIcon({ size = 14 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M5 12h14" />
      <path d="m13 6 6 6-6 6" />
    </svg>
  )
}

const PRIVATE_SPACES: SpaceTile[] = [
  {
    href: ROUTES.HEALING,
    title: 'Healing Journey',
    description: 'Explore tools for healing at your own pace.',
    tone: 'sage',
    icon: <LotusIcon />,
  },
  {
    href: ROUTES.JOURNAL,
    title: 'Private Journal',
    description: 'Write your thoughts in a locked private space.',
    tone: 'rose',
    icon: <JournalIcon />,
  },
  {
    href: ROUTES.SUPPORT,
    title: 'Talk to someone',
    description: 'Connect with a verified counsellor or support.',
    tone: 'sage',
    icon: <HeadsetIcon />,
  },
]

const FUTURE_TRACKS: FutureTrack[] = [
  {
    id: 'safety-confidence',
    href: ROUTES.COURSES,
    title: 'Safety & Confidence',
    coursesCount: '5 courses',
    image: '/images/courses/safety-confidence.jpg',
    alt: 'Shield pendant with a warm glowing heart',
  },
  {
    id: 'money-business',
    href: ROUTES.COURSES,
    title: 'Money & Business',
    coursesCount: '6 courses',
    image: '/images/courses/money-business.jpg',
    alt: 'Stack of gold coins beside a growing green sprout',
  },
  {
    id: 'digital-technology',
    href: ROUTES.COURSES,
    title: 'Digital & Technology',
    coursesCount: '7 courses',
    image: '/images/courses/digital-technology.jpg',
    alt: 'Laptop on a sunlit desk with a small green plant',
  },
  {
    id: 'creative-care',
    href: ROUTES.COURSES,
    title: 'Creative & Care',
    coursesCount: '5 courses',
    image: '/images/courses/creative-care.jpg',
    alt: 'Wooden artist palette and paintbrush',
  },
]

export function DashboardHome() {
  const { profile } = useProfile()
  const router = useRouter()

  useEffect(() => {
    if (profile.door === 'supporter') router.replace(ROUTES.SUPPORTER)
  }, [profile.door, router])

  if (profile.door === 'supporter') return null

  return (
    <main id="main-content" className="sb-dashboard" aria-label="Home">
      <section className="sb-hero" aria-label="Welcome and current healing step">
        <div>
          <h1 className="sb-hero-title">
            {profile.nickname ? `Welcome back, ${profile.nickname}.` : 'Welcome back.'}
          </h1>
          <p className="sb-hero-sub">
            Take today one step at a time. You don&apos;t have to figure everything out today.
          </p>
        </div>

        <article className="sb-continue-card">
          <img
            src="/images/healing/healing-path.jpg"
            alt="Woman looking out toward warm hills at sunrise"
            className="sb-continue-thumb"
          />
          <div className="sb-continue-body">
            <p className="sb-continue-eyebrow">Continue your healing</p>
            <h2 className="sb-continue-title">Healing Path: Understanding Trauma and Recovery</h2>
            <div className="sb-progress-row">
              <div
                className="sb-progress-track"
                role="progressbar"
                aria-valuenow={HEALING_PROGRESS}
                aria-valuemin={0}
                aria-valuemax={100}
                aria-label="Healing course progress"
              >
                <div className="sb-progress-fill" style={{ width: `${HEALING_PROGRESS}%` }} />
              </div>
              <span className="sb-progress-pct">{HEALING_PROGRESS}%</span>
            </div>
            <Link href={ROUTES.HEALING} className="sb-cta-btn">
              <span>Continue Learning</span>
              <ArrowRightIcon />
            </Link>
          </div>
        </article>
      </section>

      <section className="sb-section" aria-labelledby="private-space-heading">
        <h2 id="private-space-heading" className="sb-section-title">
          Your private space
        </h2>
        <div className="sb-space-grid">
          {PRIVATE_SPACES.map((space) => (
            <Link
              key={space.href}
              href={space.href}
              className={`sb-space-card sb-space-card--${space.tone}`}
            >
              <span className="sb-space-icon">{space.icon}</span>
              <h3 className="sb-space-title">{space.title}</h3>
              <p className="sb-space-desc">{space.description}</p>
            </Link>
          ))}
        </div>
      </section>

      <section className="sb-section" aria-labelledby="build-future-heading">
        <div className="sb-section-head">
          <div>
            <h2 id="build-future-heading" className="sb-section-title">
              Build your future
            </h2>
            <p className="sb-section-sub">Explore skills and opportunities to grow.</p>
          </div>
          <Link href={ROUTES.COURSES} className="sb-view-all">
            <span>View all</span>
            <ArrowRightIcon />
          </Link>
        </div>

        <div className="sb-future-grid">
          {FUTURE_TRACKS.map((track) => (
            <Link key={track.id} href={track.href} className="sb-future-card">
              <div className="sb-future-media">
                <img src={track.image} alt={track.alt} className="sb-future-img" />
              </div>
              <div className="sb-future-body">
                <h3 className="sb-future-title">{track.title}</h3>
                <p className="sb-future-count">{track.coursesCount}</p>
              </div>
            </Link>
          ))}
        </div>
      </section>
    </main>
  )
}
