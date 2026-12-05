import { CourseMapView } from '@/components/healing/CourseMapView'

export function generateStaticParams() {
  return [
    { pathId: 'orthodox' },
    { pathId: 'muslim' },
    { pathId: 'protestant' },
    { pathId: 'catholic' },
    { pathId: 'neutral' },
  ]
}

export default async function HealingPathPage({ params }: { params: Promise<{ pathId: string }> }) {
  const { pathId } = await params
  return <CourseMapView pathId={pathId} />
}
