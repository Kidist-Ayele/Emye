import type { ReactNode } from 'react'
import { PlatformShell, RequireOnboarded, RequireUnlocked } from '@/components/layout'

export default function PlatformLayout({ children }: { children: ReactNode }) {
  return (
    <RequireUnlocked>
      <RequireOnboarded>
        <PlatformShell>{children}</PlatformShell>
      </RequireOnboarded>
    </RequireUnlocked>
  )
}
