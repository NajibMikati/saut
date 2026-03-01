import { getMonitorDetail, seededSparkline } from '@/lib/dashboard/queries'
import { MonitorDetailClient } from './monitor-detail-client'

export const dynamic = 'force-dynamic'

export default async function MonitorDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  let data: Awaited<ReturnType<typeof getMonitorDetail>> = null
  try { data = await getMonitorDetail(id) } catch { /* */ }

  if (!data) {
    return (
      <div className="flex flex-col h-full items-center justify-center">
        <h2 className="text-[14px] font-semibold text-gray-900 mb-1">Monitor not found</h2>
        <p className="text-[13px] text-gray-400">This monitor doesn't exist or has been deleted.</p>
      </div>
    )
  }

  const pollsWithSpark = data.polls.map((p) => ({
    ...p,
    spark: seededSparkline(p.id, p.sentiment, 10),
  }))

  return <MonitorDetailClient monitor={data.monitor} polls={pollsWithSpark} voices={data.voices} />
}
