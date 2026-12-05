import { CounsellorProfileView } from '@/components/support/CounsellorProfileView'
import { COUNSELLOR_DIRECTORY } from '@/services/support.service'

export function generateStaticParams() {
  return COUNSELLOR_DIRECTORY.map((c) => ({ counsellorId: c.id }))
}

export default async function CounsellorPage({ params }: { params: Promise<{ counsellorId: string }> }) {
  const { counsellorId } = await params
  return <CounsellorProfileView counsellorId={counsellorId} />
}
