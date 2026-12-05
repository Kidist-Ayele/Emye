'use client'

import { ROUTES } from '@/constants/routes'
import { healingService } from '@/services/healing.service'
import { PageContainer } from '@/components/layout'
import { AudioPlayer } from '@/components/shared'
import { Card, Placeholder } from '@/components/ui'

export function LessonView({ lessonId }: { lessonId: string }) {
  const lesson = healingService.getLessonById(lessonId)

  return (
    <PageContainer
      narrow
      backTo={ROUTES.HEALING}
      backLabel="Course map"
      eyebrow={lesson ? `Step ${lesson.step} · ${lesson.durationMinutes} min` : 'Healing lesson'}
      statusLabel="Works offline"
      title={lesson?.title ?? 'Healing lesson'}
      subtitle={lesson?.summary}
    >
      {lesson && <AudioPlayer textToRead={`${lesson.title}. ${lesson.summary}`} />}
      <Card className="stack">
        <Placeholder feature="healing-course">
          <span>Lesson detail, recorded audio playback, and reflection question</span>
        </Placeholder>
      </Card>
    </PageContainer>
  )
}
