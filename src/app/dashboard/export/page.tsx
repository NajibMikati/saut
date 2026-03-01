import { getPolls } from '@/lib/dashboard/queries'
import { ExportClient } from './export-client'

export const dynamic = 'force-dynamic'

export default async function ExportPage() {
  const polls = await getPolls()
  return <ExportClient polls={polls.map((p) => ({ id: p.id, title: p.question }))} />
}
