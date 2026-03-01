import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const range = new URL(req.url).searchParams.get('range') || '30d'
  const days = { '7d': 7, '30d': 30, '90d': 90, '24h': 1 }[range] ?? 30
  const since = new Date(Date.now() - days * 86_400_000).toISOString()

  const supabase = createServiceClient()

  const { data: trends, error } = await supabase
    .from('poll_trends')
    .select('option_name, percentage, snapshot_at')
    .eq('poll_id', id)
    .gte('snapshot_at', since)
    .order('snapshot_at', { ascending: true })

  if (error || !trends?.length) {
    // Generate mock sparkline data
    const mockData: Record<string, { date: string; value: number }[]> = {}
    const optNames = ['Supportive', 'Critical', 'Neutral']
    const bases = [55, 25, 20]
    for (let j = 0; j < optNames.length; j++) {
      const name = optNames[j]!
      let v = bases[j]!
      mockData[name] = Array.from({ length: days }, (_, i) => {
        const d = new Date(); d.setDate(d.getDate() - (days - 1 - i))
        v += (Math.random() - 0.5) * 8
        v = Math.max(5, Math.min(95, v))
        return { date: d.toISOString().split('T')[0]!, value: Math.round(v) }
      })
    }
    return Response.json({ trends: mockData, source: 'generated' })
  }

  const grouped = trends.reduce<Record<string, { date: string; value: number }[]>>((acc, t) => {
    if (!acc[t.option_name]) acc[t.option_name] = []
    acc[t.option_name]!.push({ date: t.snapshot_at, value: t.percentage })
    return acc
  }, {})

  return Response.json({ trends: grouped, source: 'database' })
}
