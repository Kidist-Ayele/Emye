import { CourseDetailView } from '@/components/courses/CourseDetailView'
import { coursesService } from '@/services/courses.service'

export function generateStaticParams() {
  return coursesService.getCourses().map((c) => ({ courseId: c.id }))
}

export default async function CourseDetailPage({ params }: { params: Promise<{ courseId: string }> }) {
  const { courseId } = await params
  return <CourseDetailView courseId={courseId} />
}
