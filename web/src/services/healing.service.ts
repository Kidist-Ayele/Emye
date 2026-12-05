import type { HealingLesson } from '@/types/healing.types'
import type { FaithPath } from '@/types/user.types'

const SAMPLE_LESSONS: HealingLesson[] = [
  {
    id: 'step-1',
    step: 1,
    title: 'You are safe to pause here',
    summary: 'A short grounding reflection reminding you that what happened was never your fault.',
    durationMinutes: 5,
    faithPath: 'all',
    audioAvailable: true,
  },
  {
    id: 'step-2',
    step: 2,
    title: "Understanding your body's response",
    summary: 'Why freezing or feeling numb is a natural protective response—never weakness or consent.',
    durationMinutes: 8,
    faithPath: 'all',
    audioAvailable: true,
  },
  {
    id: 'step-3',
    step: 3,
    title: 'Rebuilding steadiness and hope',
    summary: 'Gentle daily steps to care for sleep, breath, and trust at your own pace.',
    durationMinutes: 7,
    faithPath: 'all',
    audioAvailable: true,
  },
]

export const healingService = {
  getLessons(path?: FaithPath): HealingLesson[] {
    if (!path) return SAMPLE_LESSONS
    return SAMPLE_LESSONS.filter((l) => l.faithPath === 'all' || l.faithPath === path)
  },
  getLessonById(id: string): HealingLesson | undefined {
    return SAMPLE_LESSONS.find((l) => l.id === id)
  },
}
