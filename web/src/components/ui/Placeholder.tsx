import type { ReactNode } from 'react'

export function Placeholder({ feature, children }: { feature: string; children?: ReactNode }) {
  return (
    <div className="placeholder stack">
      <strong>In progress: {feature}</strong>
      {children}
    </div>
  )
}
