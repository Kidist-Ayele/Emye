import { Suspense } from 'react'
import { JournalEditorView } from '@/components/journal/JournalEditorView'

export default function JournalNewPage() {
  return (
    <Suspense fallback={null}>
      <JournalEditorView />
    </Suspense>
  )
}
