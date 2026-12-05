import { Suspense } from 'react'
import { LiveSessionView } from '@/components/support/LiveSessionView'

export default function SupportSessionPage() {
  return (
    <Suspense fallback={null}>
      <LiveSessionView />
    </Suspense>
  )
}
