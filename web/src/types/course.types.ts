export type CourseTrack = 'safety' | 'money' | 'digital' | 'creative'

export type SkillCourse = {
  id: string
  track: CourseTrack
  title: string
  summary: string
  duration: string
  offlineReady: boolean
}
