import { LessonView } from '@/components/healing/LessonView'
import { healingService } from '@/services/healing.service'

export function generateStaticParams() {
  return healingService.getLessons().map((l) => ({ lessonId: l.id }))
}

export default async function HealingLessonPage({ params }: { params: Promise<{ lessonId: string }> }) {
  const { lessonId } = await params
  return <LessonView lessonId={lessonId} />
}
