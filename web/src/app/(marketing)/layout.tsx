import type { ReactNode } from 'react'

export default function MarketingLayout({ children }: { children: ReactNode }) {
  return (
    <div className="app-frame">
      <div className="app-main-wrap">{children}</div>
    </div>
  )
}
