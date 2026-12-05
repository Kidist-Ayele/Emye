import { ROUTES } from './routes'

export type NavItem = {
  href: string
  label: string
  matchPrefix?: string
}

export const SURVIVOR_NAV: NavItem[] = [
  { href: ROUTES.DASHBOARD, label: 'Dashboard' },
  { href: ROUTES.HEALING, label: 'Healing journey', matchPrefix: ROUTES.HEALING },
  { href: ROUTES.JOURNAL, label: 'Private journal', matchPrefix: ROUTES.JOURNAL },
  { href: ROUTES.SUPPORT, label: 'Support directory', matchPrefix: ROUTES.SUPPORT },
  { href: ROUTES.REPORTING, label: 'Reporting & referrals', matchPrefix: ROUTES.REPORTING },
  { href: ROUTES.URGENT_CARE, label: 'Urgent care', matchPrefix: ROUTES.URGENT_CARE },
  { href: ROUTES.SAFETY, label: 'Safety', matchPrefix: ROUTES.SAFETY },
]

export const SUPPORTER_NAV: NavItem[] = [
  { href: ROUTES.SUPPORTER, label: 'Supporter guide', matchPrefix: ROUTES.SUPPORTER },
  { href: ROUTES.SAFETY, label: 'Safety', matchPrefix: ROUTES.SAFETY },
  { href: ROUTES.SETTINGS, label: 'Settings', matchPrefix: ROUTES.SETTINGS },
]
