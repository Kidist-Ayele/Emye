'use client'

import Link from 'next/link'
import type { NavItem } from '@/constants/navigation'
import { ROUTES } from '@/constants/routes'

export function isNavActive(pathname: string, item: NavItem): boolean {
  if (item.href === ROUTES.DASHBOARD) return pathname === ROUTES.DASHBOARD
  return pathname === item.href || (item.matchPrefix ? pathname.startsWith(item.matchPrefix + '/') : false)
}

export function MobileMenu({
  open,
  pathname,
  navItems,
}: {
  open: boolean
  pathname: string
  navItems: NavItem[]
}) {
  if (!open) return null

  return (
    <nav id="mobile-primary-nav" className="mobile-drawer" aria-label="Mobile primary">
      <ul className="mobile-drawer-list">
        {navItems.map((item) => (
          <li key={item.href}>
            <Link
              href={item.href}
              className="nav-link"
              aria-current={isNavActive(pathname, item) ? 'page' : undefined}
            >
              {item.label}
            </Link>
          </li>
        ))}
        <li>
          <Link
            href={ROUTES.SETTINGS}
            className="nav-link"
            aria-current={pathname === ROUTES.SETTINGS ? 'page' : undefined}
          >
            Privacy &amp; voice settings
          </Link>
        </li>
      </ul>
    </nav>
  )
}
