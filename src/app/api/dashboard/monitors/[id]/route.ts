import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const range = new URL(req.url).searchParams.get('range') || '30d'
  const days = { '24h': 1, '7d': 7, '30d': 30, '90d': 90 }[range] ?? 30
  const since = new Date(Date.now() - days * 86_400_000).toISOString()

  const supabase = createServiceClient()

  const { data: monitor, error } = await supabase
    .from('monitors')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !monitor) {
    return Response.json({ error: 'Monitor not found' }, { status: 404 })
  }

  // Get linked polls
  const { data: links } = await supabase
    .from('monitor_polls')
    .select('poll_id, relevance_score')
    .eq('monitor_id', id)

  const pollIds = links?.map((l) => l.poll_id) ?? []

  // Get poll metadata + options
  let polls: unknown[] = []
  if (pollIds.length) {
    const { data: pollRows } = await supabase
      .from('polls')
      .select('id, topic, category, region, status, created_at')
      .in('id', pollIds)

    const { data: allOptions } = await supabase
      .from('poll_options')
      .select('poll_id, name, percentage, post_count, delta_24h, sentiment_score')
      .in('poll_id', pollIds)

    polls = (pollRows ?? []).map((p) => {
      const opts = allOptions?.filter((o) => o.poll_id === p.id) ?? []
      const total = opts.reduce((s, o) => s + (o.post_count || 0), 0)
      const weighted = opts.reduce((s, o) => s + (o.sentiment_score || 50) * (o.post_count || 0), 0)
      return {
        id: p.id,
        question: p.topic,
        category: p.category,
        region: p.region,
        status: p.status,
        options: opts,
        voices: total,
        sentiment: total > 0 ? Math.round(weighted / total) : 50,
        delta_24h: opts.length > 0
          ? Math.round(opts.reduce((s, o) => s + (o.delta_24h || 0), 0) / opts.length * 10) / 10
          : 0,
      }
    })
  }

  // Get voices for this monitor's polls
  let voices: unknown[] = []
  if (pollIds.length) {
    const { data: voiceRows } = await supabase
      .from('poll_voices')
      .select('id, poll_id, platform, author_name, author_handle, content, stance, engagement, external_url, posted_at')
      .in('poll_id', pollIds)
      .gte('posted_at', since)
      .order('posted_at', { ascending: false })
      .limit(50)

    voices = (voiceRows ?? []).map((v) => ({
      id: v.id,
      pollId: v.poll_id,
      platform: v.platform,
      author: v.author_handle || v.author_name,
      text: v.content,
      stance: v.stance,
      engagement: v.engagement,
      url: v.external_url,
      time: v.posted_at,
    }))
  }

  // Get trends for chart
  let trends: Record<string, { date: string; value: number }[]> = {}
  if (pollIds.length) {
    const { data: trendRows } = await supabase
      .from('poll_trends')
      .select('poll_id, option_name, percentage, snapshot_at')
      .in('poll_id', pollIds)
      .gte('snapshot_at', since)
      .order('snapshot_at', { ascending: true })

    if (trendRows?.length) {
      for (const t of trendRows) {
        const key = `${t.poll_id}|${t.option_name}`
        if (!trends[key]) trends[key] = []
        trends[key]!.push({ date: t.snapshot_at, value: t.percentage })
      }
    }
  }

  return Response.json({
    monitor: {
      id: monitor.id,
      title: monitor.title,
      description: monitor.description,
      color: monitor.color || '#6b7280',
      platforms: monitor.platforms,
      regions: monitor.regions,
      keywords: monitor.keywords,
      is_active: monitor.is_active,
    },
    polls,
    voices,
    trends,
  })
}
