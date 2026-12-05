import { Suspense } from 'react'
import { ReportFormView } from '@/components/reporting/ReportFormView'

export default function ReportingFormPage() {
  return (
    <Suspense fallback={null}>
      <ReportFormView />
    </Suspense>
  )
}
