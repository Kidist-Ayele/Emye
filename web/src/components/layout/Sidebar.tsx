'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { ROUTES } from '@/constants/routes'
import { useProfile } from '@/contexts/LanguageContext'
import { useLock } from '@/contexts/LockContext'
import { speakText, stopSpeaking } from '@/hooks/useAudio'
import { Icon } from '@/components/ui/Icon'
import { LanguageSelector } from '@/components/shared/LanguageSelector'
import { SeneBelMark } from '@/components/shared/Logo'
import './Sidebar.css'

export type TopbarConfig = {
  title?: string
  backHref?: string
  progress?: { current: number; total: number }
  showBell?: boolean
}

type SidebarNavItem = {
  href: string
  label: string
  matchPrefix?: string
  icon: (active: boolean) => ReactNode
}

const TopbarContext = createContext<(config: TopbarConfig | null) => void>(() => {})
const PlatformHeaderActiveContext = createContext(false)

export function useInsidePlatformShell(): boolean {
  return useContext(PlatformHeaderActiveContext)
}

export function useTopbar(config: TopbarConfig | null) {
  const setConfig = useContext(TopbarContext)
  const key = config
    ? `${config.title ?? ''}|${config.backHref ?? ''}|${config.progress?.current ?? ''}/${config.progress?.total ?? ''}|${String(config.showBell)}`
    : 'none'

  useEffect(() => {
    setConfig(config)
    return () => setConfig(null)
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [key, setConfig])
}

function LotusIcon({ size = 18 }: { size?: number }) {
  return (
    <svg width={size} height={size} viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 20c4.5-2.6 7-6.4 7-10.5-2.6.4-4.7 1.8-7 4.2-2.3-2.4-4.4-3.8-7-4.2 0 4.1 2.5 7.9 7 10.5Z" />
      <path d="M12 13.7c1.6-2.4 2-5.1 0-8.2-2 3.1-1.6 5.8 0 8.2Z" />
    </svg>
  )
}

function HomeIcon({ filled }: { filled: boolean }) {
  return filled ? (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 3.2 4 9.6V20a1 1 0 0 0 1 1h4.5v-5.5h5V21H19a1 1 0 0 0 1-1V9.6L12 3.2Z" />
    </svg>
  ) : (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M3 10.5 12 3l9 7.5" />
      <path d="M5.5 9.5V20h13V9.5" />
      <path d="M10 20v-5.5h4V20" />
    </svg>
  )
}

function JournalIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <rect x="5" y="3.5" width="14" height="17" rx="2" />
      <path d="M9 3.5v17" />
      <path d="M12.5 8.5h3.5" />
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

function OpenBookIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M12 6.5c-2-1.4-4.5-1.8-7.5-1.5v12.5c3-.3 5.5.1 7.5 1.5 2-1.4 4.5-1.8 7.5-1.5V5c-3-.3-5.5.1-7.5 1.5Z" />
      <path d="M12 6.5V19" />
    </svg>
  )
}

function ReportIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z" />
      <path d="M14 3v5h5" />
      <path d="M9 13h6M9 17h4" />
    </svg>
  )
}

function SettingsIcon() {
  return (
    <svg width="18" height="18" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.85" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <circle cx="12" cy="12" r="3" />
      <path d="M19.4 15a1.6 1.6 0 0 0 .32 1.76l.06.06a2 2 0 1 1-2.83 2.83l-.06-.06a1.6 1.6 0 0 0-1.76-.32 1.6 1.6 0 0 0-.98 1.46V21a2 2 0 1 1-4 0v-.09a1.6 1.6 0 0 0-1.05-1.46 1.6 1.6 0 0 0-1.76.32l-.06.06a2 2 0 1 1-2.83-2.83l.06-.06a1.6 1.6 0 0 0 .32-1.76 1.6 1.6 0 0 0-1.46-.98H3a2 2 0 1 1 0-4h.09a1.6 1.6 0 0 0 1.46-1.05 1.6 1.6 0 0 0-.32-1.76l-.06-.06a2 2 0 1 1 2.83-2.83l.06.06a1.6 1.6 0 0 0 1.76.32h.07a1.6 1.6 0 0 0 .91-1.46V3a2 2 0 1 1 4 0v.09a1.6 1.6 0 0 0 .98 1.46 1.6 1.6 0 0 0 1.76-.32l.06-.06a2 2 0 1 1 2.83 2.83l-.06.06a1.6 1.6 0 0 0-.32 1.76v.07a1.6 1.6 0 0 0 1.46.91H21a2 2 0 1 1 0 4h-.09a1.6 1.6 0 0 0-1.51 1.05Z" />
    </svg>
  )
}

function ShieldIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="currentColor" aria-hidden="true">
      <path d="M12 2.5 4.5 5.8v5.7c0 4.9 3.2 9.4 7.5 10.6 4.3-1.2 7.5-5.7 7.5-10.6V5.8L12 2.5Z" />
    </svg>
  )
}

function ExitIcon() {
  return (
    <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M14 7V5a2 2 0 0 0-2-2H5a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h7a2 2 0 0 0 2-2v-2" />
      <path d="M9 12h12" />
      <path d="m18 9 3 3-3 3" />
    </svg>
  )
}

function BellIcon() {
  return (
    <svg width="17" height="17" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.9" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M18 8a6 6 0 0 0-12 0c0 7-3 8.5-3 8.5h18s-3-1.5-3-8.5" />
      <path d="M10.3 20a2 2 0 0 0 3.4 0" />
    </svg>
  )
}

function ArrowLeftIcon() {
  return (
    <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.1" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
      <path d="M19 12H5" />
      <path d="m11 6-6 6 6 6" />
    </svg>
  )
}

function MenuIcon() {
  return (
    <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" aria-hidden="true">
      <path d="M4 7h16M4 12h16M4 17h16" />
    </svg>
  )
}

const SURVIVOR_SIDEBAR_ITEMS: SidebarNavItem[] = [
  { href: ROUTES.DASHBOARD, label: 'Home', icon: (active) => <HomeIcon filled={active} /> },
  { href: ROUTES.HEALING, label: 'Healing Journey', matchPrefix: ROUTES.HEALING, icon: () => <LotusIcon /> },
  { href: ROUTES.JOURNAL, label: 'Private Journal', matchPrefix: ROUTES.JOURNAL, icon: () => <JournalIcon /> },
  { href: ROUTES.SUPPORT, label: 'Talk to someone', matchPrefix: ROUTES.SUPPORT, icon: () => <HeadsetIcon /> },
  { href: ROUTES.COURSES, label: 'Build your future', matchPrefix: ROUTES.COURSES, icon: () => <OpenBookIcon /> },
  { href: ROUTES.REPORTING, label: 'Report', matchPrefix: ROUTES.REPORTING, icon: () => <ReportIcon /> },
  { href: ROUTES.SETTINGS, label: 'Privacy & Security', matchPrefix: ROUTES.SETTINGS, icon: () => <SettingsIcon /> },
]

const SUPPORTER_SIDEBAR_ITEMS: SidebarNavItem[] = [
  { href: ROUTES.SUPPORTER, label: 'Supporter guide', matchPrefix: ROUTES.SUPPORTER, icon: () => <OpenBookIcon /> },
  { href: ROUTES.SAFETY, label: 'Safety', matchPrefix: ROUTES.SAFETY, icon: () => <ShieldIcon /> },
  { href: ROUTES.SETTINGS, label: 'Privacy & Security', matchPrefix: ROUTES.SETTINGS, icon: () => <SettingsIcon /> },
]

function isSupporterMode(door: string | undefined, pathname: string): boolean {
  return door === 'supporter' || pathname.startsWith(ROUTES.SUPPORTER)
}

function isSidebarItemActive(pathname: string, item: SidebarNavItem): boolean {
  if (pathname === item.href) return true
  if (item.matchPrefix && pathname.startsWith(`${item.matchPrefix}/`)) return true
  return false
}

function getDefaultTopbar(pathname: string): TopbarConfig {
  if (pathname === ROUTES.DASHBOARD) return { title: 'Home', showBell: true }
  if (pathname.startsWith(ROUTES.HEALING)) {
    return {
      title: 'Healing Journey',
      backHref: ROUTES.DASHBOARD,
      showBell: true,
    }
  }
  if (pathname.startsWith(`${ROUTES.JOURNAL}/`)) {
    return { title: 'Private Journal', backHref: ROUTES.JOURNAL, showBell: true }
  }
  if (pathname === ROUTES.JOURNAL) {
    return { title: 'Private Journal', backHref: ROUTES.DASHBOARD, showBell: true }
  }
  if (pathname.startsWith(`${ROUTES.SUPPORT}/`)) {
    return { title: 'Talk to someone', backHref: ROUTES.SUPPORT, showBell: true }
  }
  if (pathname === ROUTES.SUPPORT) {
    return { title: 'Talk to someone', backHref: ROUTES.DASHBOARD, showBell: true }
  }
  if (pathname.startsWith(`${ROUTES.COURSES}/`)) {
    return { title: 'Build your future', backHref: ROUTES.COURSES, showBell: true }
  }
  if (pathname === ROUTES.COURSES) {
    return { title: 'Build your future', backHref: ROUTES.DASHBOARD, showBell: true }
  }
  if (pathname.startsWith(ROUTES.SETTINGS)) {
    return { title: 'Privacy & Security', backHref: ROUTES.DASHBOARD, showBell: true }
  }
  if (pathname.startsWith(ROUTES.URGENT_CARE)) {
    return { title: 'Urgent care', backHref: ROUTES.DASHBOARD, showBell: true }
  }
  if (pathname.startsWith(`${ROUTES.REPORTING}/`)) {
    return { title: 'Reporting & referrals', backHref: ROUTES.REPORTING, showBell: true }
  }
  if (pathname === ROUTES.REPORTING) {
    return { title: 'Report', backHref: ROUTES.DASHBOARD, showBell: true }
  }
  if (pathname.startsWith(ROUTES.SAFETY)) {
    return { title: 'Safety', backHref: ROUTES.DASHBOARD, showBell: true }
  }
  if (pathname.startsWith(`${ROUTES.SUPPORTER}/`)) {
    return { title: 'Supporter guide', backHref: ROUTES.SUPPORTER, showBell: true }
  }
  if (pathname === ROUTES.SUPPORTER) {
    return { title: 'Supporter guide', showBell: true }
  }
  return { title: 'Home', showBell: true }
}

export function Sidebar({
  open = false,
  onClose,
}: {
  open?: boolean
  onClose?: () => void
}) {
  const pathname = usePathname()
  const { profile } = useProfile()
  const { lock } = useLock()

  const isSupporter = isSupporterMode(profile.door, pathname)
  const navItems = isSupporter ? SUPPORTER_SIDEBAR_ITEMS : SURVIVOR_SIDEBAR_ITEMS
  const homeHref = isSupporter ? ROUTES.SUPPORTER : ROUTES.DASHBOARD

  function handleQuickExit() {
    stopSpeaking()
    lock()
    window.location.replace(ROUTES.GATE)
  }

  return (
    <aside className={`sb-sidebar ${open ? 'is-open' : ''}`} aria-label="Primary navigation">
      <div>
        <Link href={homeHref} className="sb-brand" onClick={onClose}>
          <span className="sb-brand-mark">
            <SeneBelMark size={34} />
          </span>
          <span>
            <span className="sb-brand-title">ኀላዊ</span>
            <span className="sb-brand-sub">Heal • Grow • Thrive</span>
          </span>
        </Link>

        <nav className="sb-nav">
          {navItems.map((item) => {
            const active = isSidebarItemActive(pathname, item)
            return (
              <Link
                key={item.href}
                href={item.href}
                className={`sb-nav-link ${active ? 'is-active' : ''}`}
                aria-current={active ? 'page' : undefined}
                onClick={onClose}
              >
                {item.icon(active)}
                <span>{item.label}</span>
              </Link>
            )
          })}
        </nav>
      </div>

      <div className="sb-sidebar-actions">
        {!isSupporter && (
          <Link href={ROUTES.SAFETY} className="sb-crisis-btn" onClick={onClose}>
            <ShieldIcon />
            <span>I&apos;m not safe right now</span>
          </Link>
        )}
        <button type="button" className="sb-exit-btn" onClick={handleQuickExit}>
          <ExitIcon />
          <span>Quick Exit</span>
        </button>
      </div>

      <svg
        width="108"
        height="96"
        viewBox="0 0 110 100"
        fill="none"
        stroke="currentColor"
        strokeWidth="1.6"
        className="sb-sidebar-watermark"
        aria-hidden="true"
      >
        <path d="M8 96C26 70 46 46 68 24" />
        <path d="M26 74c2-15 11-26 24-30-2 14-10 25-24 30Z" fill="currentColor" fillOpacity="0.16" />
        <path d="M44 54c14-2 25-11 29-24-14 2-25 10-29 24Z" fill="currentColor" fillOpacity="0.14" />
        <path d="M16 86c-4-14 1-27 12-34 3 13-1 26-12 34Z" fill="currentColor" fillOpacity="0.14" />
      </svg>
    </aside>
  )
}

export function PlatformShell({ children }: { children: ReactNode }) {
  const pathname = usePathname()
  const { profile } = useProfile()
  const { lock } = useLock()
  const isSupporter = isSupporterMode(profile.door, pathname)
  const [drawerOpen, setDrawerOpen] = useState(false)
  const [listening, setListening] = useState(false)
  const [customTopbar, setCustomTopbar] = useState<TopbarConfig | null>(null)

  const defaults = getDefaultTopbar(pathname)
  const topbar: TopbarConfig = { ...defaults, ...customTopbar }
  const progressPct = topbar.progress
    ? Math.min(100, Math.round((topbar.progress.current / topbar.progress.total) * 100))
    : 0

  useEffect(() => {
    setDrawerOpen(false)
    setListening(false)
    stopSpeaking()
  }, [pathname])

  useEffect(() => {
    if (!drawerOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setDrawerOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [drawerOpen])

  function handleQuickExit() {
    stopSpeaking()
    lock()
    window.location.replace(ROUTES.GATE)
  }

  function handleListenToggle() {
    if (listening) {
      stopSpeaking()
      setListening(false)
      return
    }
    const heading = document.querySelector('main h1')?.textContent?.trim()
    const mainText = document.querySelector('main')?.textContent?.trim()?.slice(0, 260)
    const announcement = heading || mainText || 'ኀላዊ private healing space'
    setListening(true)
    speakText(announcement, profile.language)
    window.setTimeout(() => setListening(false), 6000)
  }

  return (
    <PlatformHeaderActiveContext.Provider value={Boolean(topbar.backHref)}>
      <TopbarContext.Provider value={setCustomTopbar}>
      <div className="sb-shell">
        <a href="#main-content" className="skip-link visually-hidden">
          Skip to main content
        </a>

        <div
          className={`sb-drawer-backdrop ${drawerOpen ? 'is-open' : ''}`}
          onClick={() => setDrawerOpen(false)}
          aria-hidden="true"
        />

        <Sidebar open={drawerOpen} onClose={() => setDrawerOpen(false)} />

        <div className="sb-main">
          <header className="sb-topbar">
            <div className="sb-topbar-left">
              <button
                type="button"
                className="sb-menu-btn"
                aria-label="Open navigation menu"
                aria-expanded={drawerOpen}
                onClick={() => setDrawerOpen((v) => !v)}
              >
                <MenuIcon />
              </button>

              {topbar.backHref && (
                <Link href={topbar.backHref} className="sb-back-btn" aria-label="Back" title="Back">
                  <ArrowLeftIcon />
                </Link>
              )}

              <span className="sb-page-label">{topbar.title}</span>

              {topbar.progress && (
                <div className="sb-top-progress">
                  <div
                    className="sb-top-track"
                    role="progressbar"
                    aria-valuenow={topbar.progress.current}
                    aria-valuemin={1}
                    aria-valuemax={topbar.progress.total}
                    aria-label={`Lesson ${topbar.progress.current} of ${topbar.progress.total}`}
                  >
                    <div className="sb-top-fill" style={{ width: `${progressPct}%` }} />
                  </div>
                  <span className="sb-step-count">
                    {topbar.progress.current} / {topbar.progress.total}
                  </span>
                </div>
              )}
            </div>

            <div className="sb-topbar-actions">
              <LanguageSelector />

              <button
                type="button"
                className={`icon-action-btn ${listening ? 'active' : ''}`}
                onClick={handleListenToggle}
                aria-pressed={listening}
                aria-label={listening ? 'Stop reading page aloud' : 'Listen to this page'}
              >
                <Icon name={listening ? 'stop' : 'volume'} size={18} />
                <span className="hide-sm">{listening ? 'Stop' : 'Listen'}</span>
              </button>

              {topbar.showBell !== false && (
                <Link
                  href={ROUTES.SETTINGS}
                  className="sb-icon-circle"
                  aria-label="Reminders and notifications"
                  title="Reminders & notifications"
                >
                  <BellIcon />
                </Link>
              )}
              <Link
                href={ROUTES.SETTINGS}
                className="sb-profile-pill"
                aria-label="Profile and privacy settings"
                title={profile.nickname ? `${profile.nickname} · Profile & Settings` : 'Profile & Settings'}
              >
                <span className="sb-avatar">
                  {profile.nickname?.trim().charAt(0).toUpperCase() || 'A'}
                </span>
                {profile.nickname && <span className="sb-profile-name hide-sm">{profile.nickname}</span>}
              </Link>
            </div>
          </header>

          <div className="sb-main-body">{children}</div>
        </div>

        <div className={`sb-mobile-bar ${isSupporter ? 'is-supporter' : ''}`} aria-label="Safety shortcuts">
          {!isSupporter && (
            <Link href={ROUTES.SAFETY} className="sb-crisis-btn">
              <ShieldIcon />
              <span>I&apos;m not safe right now</span>
            </Link>
          )}
          <button
            type="button"
            className="sb-exit-btn"
            onClick={handleQuickExit}
            style={{ width: isSupporter ? '100%' : 'auto' }}
          >
            <ExitIcon />
            <span>Quick Exit</span>
          </button>
        </div>
      </div>
      </TopbarContext.Provider>
    </PlatformHeaderActiveContext.Provider>
  )
}
