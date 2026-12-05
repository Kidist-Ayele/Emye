import { COURSE_CATALOGUE, COURSE_TRACKS } from '@/data/courses.catalogue'
import type { CourseTrackInfo, SkillCourse } from '@/types/course.types'

/**
 * Skills catalogue. Bundled with the app so it works offline and before any
 * network request (docs/API.md). Kept synchronous because `generateStaticParams`
 * uses it at build time for the static export.
 *
 * Future Go backend: `GET /api/courses` could refresh this list when online,
 * with the bundled copy remaining the offline fallback.
 */
export const coursesService = {
  getCourses(): SkillCourse[] {
    return COURSE_CATALOGUE
  },
  getCourseById(id: string): SkillCourse | undefined {
    return COURSE_CATALOGUE.find((c) => c.id === id)
  },
  getTracks(): CourseTrackInfo[] {
    return COURSE_TRACKS
  },
}
