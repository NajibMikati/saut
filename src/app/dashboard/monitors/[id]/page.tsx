import { getMonitorDetail } from '@/lib/dashboard/queries'
import { MonitorDetailClient } from './monitor-detail-client'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

interface PageProps { params: Promise<{ id: string }> }

export default async function MonitorDetailPage({ params }: PageProps) {
  const { id } = await params
  const data = await getMonitorDetail(id)
  if (!data) redirect('/dashboard/monitors')
  return <MonitorDetailClient monitor={data.monitor} polls={data.polls} voices={data.voices} />
}
