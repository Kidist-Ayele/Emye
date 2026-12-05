import { SupporterModuleView } from '@/components/supporter/SupporterModuleView'
import { supporterService } from '@/services/supporter.service'

export function generateStaticParams() {
  return supporterService.getModules().map((m) => ({ moduleId: m.id }))
}

export default async function SupporterModulePage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params
  return <SupporterModuleView moduleId={moduleId} />
}
