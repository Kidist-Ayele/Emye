'use client'

import { HealingJourneyView } from './HealingJourneyView'

export function LessonView({ lessonId }: { lessonId: string }) {
  return <HealingJourneyView initialLessonId={lessonId} />
}
