import Link from 'next/link'
import { ROUTES } from '@/constants/routes'
import { Icon } from '@/components/ui/Icon'

export function Logo({ href = ROUTES.DASHBOARD, compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="brand-link" aria-label="Mela home">
      <span style={{ color: 'var(--primary)', display: 'inline-flex' }}>
        <Icon name="leaf" size={compact ? 22 : 26} />
      </span>
      <span className="brand-wordmark" style={compact ? { fontSize: '1.125rem' } : undefined}>
        Mela
      </span>
    </Link>
  )
}
