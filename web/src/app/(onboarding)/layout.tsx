import type { ReactNode } from 'react'
import { RequireUnlocked } from '@/components/layout'

export default function OnboardingLayout({ children }: { children: ReactNode }) {
  return (
    <RequireUnlocked>
      <div className="app-frame">
        <div className="app-main-wrap">{children}</div>
      </div>
    </RequireUnlocked>
  )
}
