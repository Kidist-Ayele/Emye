'use client'

import { usePathname } from 'next/navigation'
import { ROUTES } from '@/constants/routes'
import { LinkButton } from '@/components/ui/Button'
import { Icon } from '@/components/ui/Icon'

export function SafetyBar() {
  const pathname = usePathname()
  if (pathname === ROUTES.SAFETY || pathname.startsWith(ROUTES.SUPPORTER)) return null

  return (
    <aside className="safety-bar" aria-label="Urgent safety support">
      <div className="safety-bar-inner">
        <span className="muted hide-sm" style={{ fontSize: '0.875rem' }}>
          Need immediate help or feeling unsafe? Human support &amp; emergency numbers are one tap away.
        </span>
        <LinkButton href={ROUTES.SAFETY} variant="danger" size="md">
          <Icon name="alert" size={18} />
          <span>I&apos;m not safe right now</span>
        </LinkButton>
      </div>
    </aside>
  )
}
