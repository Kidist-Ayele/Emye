import Link from 'next/link'
import { ROUTES } from '@/constants/routes'

export function SeneBelMark({ size = 32 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 36 36"
      fill="none"
      stroke="currentColor"
      strokeWidth="1.9"
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
    >
      {/* Left main leaf */}
      <path d="M16.5 31c-6.8-3.8-10.5-10.2-9.5-18.8 7.5 1.1 12.2 6.6 10.7 15.8" />
      <path d="M16.2 29.8C15 22.8 12.2 17.5 8.8 13.8" />
      {/* Right companion leaf */}
      <path d="M18 30.8c6.2-3.3 9.7-9.1 9-16.8-6.4 1-10.5 5.6-9.5 13.8" />
      <path d="M18.2 29.5c1-5.8 3.4-10.4 6.5-13.5" />
    </svg>
  )
}

export function Logo({ href = ROUTES.DASHBOARD, compact = false }: { href?: string; compact?: boolean }) {
  return (
    <Link href={href} className="brand-link" aria-label="SeneBel home">
      <span style={{ color: '#123325', display: 'inline-flex' }}>
        <SeneBelMark size={compact ? 26 : 32} />
      </span>
      <span className="brand-wordmark" style={compact ? { fontSize: '1.125rem' } : undefined}>
        ኀላዊ
      </span>
    </Link>
  )
}
