import type { ReactNode } from 'react'

export function AlertBanner({
  tone = 'privacy',
  title,
  role,
  children,
}: {
  tone?: 'info' | 'privacy' | 'warning' | 'danger'
  title?: string
  role?: 'status' | 'alert'
  children: ReactNode
}) {
  const cls = ['banner', tone === 'info' ? '' : tone].filter(Boolean).join(' ')
  const liveRole = role ?? (tone === 'danger' ? 'alert' : 'status')
  return (
    <div className={cls} role={liveRole}>
      {title && <strong style={{ fontSize: '0.9375rem' }}>{title}</strong>}
      <div className="muted" style={{ fontSize: '0.875rem' }}>
        {children}
      </div>
    </div>
  )
}
