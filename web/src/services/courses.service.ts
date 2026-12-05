import type { SkillCourse } from '@/types/course.types'

const SAMPLE_COURSES: SkillCourse[] = [
  {
    id: 'self-defence-basics',
    track: 'safety',
    title: 'Confidence & Situational Awareness',
    summary: 'Practical personal boundary awareness and calm emergency options.',
    duration: '4 lessons',
    offlineReady: true,
  },
  {
    id: 'personal-budgeting',
    track: 'money',
    title: 'Everyday Bookkeeping & Saving',
    summary: 'Manage your own money and plan small savings from your phone.',
    duration: '5 lessons',
    offlineReady: true,
  },
  {
    id: 'digital-skills-start',
    track: 'digital',
    title: 'Digital Marketing & Online Work Basics',
    summary: 'Phone-first digital skills to connect with freelance and junior opportunities.',
    duration: '6 lessons',
    offlineReady: true,
  },
  {
    id: 'creative-care-work',
    track: 'creative',
    title: 'Photography & Local Event Crafts',
    summary: 'Low-cost creative skills for flexible income close to home.',
    duration: '4 lessons',
    offlineReady: true,
  },
]

export const coursesService = {
  getCourses(): SkillCourse[] {
    return SAMPLE_COURSES
  },
  getCourseById(id: string): SkillCourse | undefined {
    return SAMPLE_COURSES.find((c) => c.id === id)
  },
}
