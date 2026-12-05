import type { ReactNode } from 'react'
import { Footer, Navbar, RequireOnboarded, RequireUnlocked, SafetyBar } from '@/components/layout'

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <RequireUnlocked>
      <RequireOnboarded>
        <div className="app-frame">
          <Navbar />
          <div className="app-main-wrap">{children}</div>
          <Footer />
          <SafetyBar />
        </div>
      </RequireOnboarded>
    </RequireUnlocked>
  )
}
