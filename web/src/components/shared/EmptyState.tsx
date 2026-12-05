import type { ReactNode } from 'react'
import { Card } from '@/components/ui/Card'

export function EmptyState({
  title,
  description,
  action,
}: {
  title: string
  description: string
  action?: ReactNode
}) {
  return (
    <Card soft className="stack">
      <strong>{title}</strong>
      <p className="muted" style={{ fontSize: '0.9375rem' }}>
        {description}
      </p>
      {action && <div>{action}</div>}
    </Card>
  )
}
