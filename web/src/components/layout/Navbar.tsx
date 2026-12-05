'use client'

import Link from 'next/link'
import { usePathname } from 'next/navigation'
import { useEffect, useState } from 'react'
import { SUPPORTER_NAV, SURVIVOR_NAV } from '@/constants/navigation'
import { ROUTES } from '@/constants/routes'
import { useProfile, useTranslation } from '@/contexts/LanguageContext'
import { speakText, stopSpeaking } from '@/hooks/useAudio'
import { Icon } from '@/components/ui/Icon'
import { LanguageSelector } from '@/components/shared/LanguageSelector'
import { Logo } from '@/components/shared/Logo'
import { QuickExit } from '@/components/shared/QuickExit'
import { MobileMenu, isNavActive } from './MobileMenu'

export function Navbar() {
  const pathname = usePathname()
  const { profile } = useProfile()
  const { t } = useTranslation()
  const [menuOpen, setMenuOpen] = useState(false)
  const [listening, setListening] = useState(false)

  const navItems = profile.door === 'supporter' ? SUPPORTER_NAV : SURVIVOR_NAV
  const homeHref = profile.door === 'supporter' ? ROUTES.SUPPORTER : ROUTES.DASHBOARD

  useEffect(() => {
    setMenuOpen(false)
  }, [pathname])

  useEffect(() => {
    if (!menuOpen) return
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setMenuOpen(false)
    }
    window.addEventListener('keydown', onKeyDown)
    return () => window.removeEventListener('keydown', onKeyDown)
  }, [menuOpen])

  function handleListenToggle() {
    if (listening) {
      stopSpeaking()
      setListening(false)
      return
    }
    const heading = document.querySelector('main h1')?.textContent?.trim()
    const mainText = document.querySelector('main')?.textContent?.trim()?.slice(0, 260)
    const announcement = heading || mainText || 'Mela private healing space'
    setListening(true)
    speakText(announcement, profile.language)
    window.setTimeout(() => setListening(false), 6000)
  }

  return (
    <header className="site-header">
      <a href="#main-content" className="skip-link visually-hidden">
        Skip to main content
      </a>

      <div className="site-container site-header-inner">
        <Logo href={homeHref} />

        <nav className="header-nav-desktop" aria-label="Primary">
          {navItems.map((item) => (
            <Link
              key={item.href}
              href={item.href}
              className="nav-link"
              aria-current={isNavActive(pathname, item) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          ))}
        </nav>

        <div className="header-actions">
          <LanguageSelector />

          <button
            type="button"
            className={`icon-action-btn ${listening ? 'active' : ''}`}
            onClick={handleListenToggle}
            aria-pressed={listening}
            aria-label={listening ? 'Stop reading page aloud' : 'Listen to this page'}
          >
            <Icon name={listening ? 'stop' : 'volume'} size={18} />
            <span className="hide-sm">{listening ? t('shell.stop') : t('shell.listen')}</span>
          </button>

          <QuickExit />

          <button
            type="button"
            className="icon-action-btn mobile-menu-toggle"
            aria-expanded={menuOpen}
            aria-controls="mobile-primary-nav"
            aria-label={menuOpen ? 'Close navigation menu' : 'Open navigation menu'}
            onClick={() => setMenuOpen((o) => !o)}
          >
            <Icon name={menuOpen ? 'close' : 'menu'} size={20} />
          </button>
        </div>
      </div>

      <MobileMenu open={menuOpen} pathname={pathname} navItems={navItems} />
    </header>
  )
}

export const SiteHeader = Navbar
