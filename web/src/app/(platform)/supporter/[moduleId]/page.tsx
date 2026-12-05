import { SUPPORTER_GUIDES } from '@/data/supporterGuides'
import { SupporterModuleView } from '@/components/supporter/SupporterModuleView'
import { supporterService } from '@/services/supporter.service'

export function generateStaticParams() {
  return SUPPORTER_GUIDES.map((g) => ({ moduleId: g.id }))
}

export default async function SupporterModulePage({ params }: { params: Promise<{ moduleId: string }> }) {
  const { moduleId } = await params
  return <SupporterModuleView moduleId={moduleId} />
}
