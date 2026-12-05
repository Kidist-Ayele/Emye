import type { ReactNode } from 'react'

export function Badge({
  tone = 'neutral',
  className = '',
  children,
}: {
  tone?: 'neutral' | 'primary' | 'warning' | 'danger'
  className?: string
  children: ReactNode
}) {
  const cls = ['pill', tone === 'neutral' ? '' : tone, className].filter(Boolean).join(' ')
  return <span className={cls}>{children}</span>
}
