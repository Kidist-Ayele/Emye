import type { CourseDelivery, CourseLevel, LessonResourceKind } from '@/types/course.types'

export const LEVEL_LABEL: Record<CourseLevel, string> = {
  beginner: 'Beginner',
  intermediate: 'Intermediate',
}

export const DELIVERY_LABEL: Record<CourseDelivery, string> = {
  online: 'Online, at your own pace',
  in_person: 'In person with a partner',
  blended: 'Online + optional in-person practice',
}

export const RESOURCE_LABEL: Record<LessonResourceKind, string> = {
  audio: 'Audio',
  worksheet: 'Worksheet',
  guide: 'Guide',
  practice: 'Practice',
}
