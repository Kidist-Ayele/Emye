import type { FaithPath } from './user.types'

export type HealingLesson = {
  id: string
  step: number
  title: string
  summary: string
  durationMinutes: number
  faithPath: FaithPath | 'all'
  audioAvailable: boolean
}
