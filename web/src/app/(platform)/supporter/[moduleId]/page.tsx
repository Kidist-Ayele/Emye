import { SupporterModuleView } from '@/components/supporter/SupporterModuleView'

export function generateStaticParams() {
  return [{ moduleId: 'listen' }, { moduleId: 'avoid' }, { moduleId: 'care' }]
}

export default async function SupporterModulePage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params
  return <SupporterModuleView moduleId={moduleId} />
}
