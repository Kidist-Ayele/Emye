import type { ReactNode } from 'react'

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'sage',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  tone?: 'sage' | 'rose' | 'sand'
}) {
  return (
    <div className={`ui-stat ui-stat--${tone}`}>
      {icon && <span className="ui-stat-icon">{icon}</span>}
      <div className="ui-stat-text">
        <span className="ui-stat-value">{value}</span>
        <span className="ui-stat-label">{label}</span>
        {hint && <span className="ui-stat-hint">{hint}</span>}
      </div>
    </div>
  )
}
