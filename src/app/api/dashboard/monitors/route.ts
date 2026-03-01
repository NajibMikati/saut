import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET() {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const supabase = createServiceClient()

  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('user_id', userId)
    .single()

  if (!workspace) return Response.json({ monitors: [] })

  const { data: monitors } = await supabase
    .from('monitors')
    .select('id, title, description, color, platforms, regions, keywords, is_active, created_at')
    .eq('workspace_id', workspace.id)
    .order('created_at', { ascending: true })

  if (!monitors?.length) return Response.json({ monitors: [] })

  // For each monitor, get linked polls and compute stats
  const result = await Promise.all(
    monitors.map(async (mon) => {
      const { data: links } = await supabase
        .from('monitor_polls')
        .select('poll_id')
        .eq('monitor_id', mon.id)

      const pollIds = links?.map((l) => l.poll_id) ?? []

      let sentiment = 50
      let totalVoices = 0
      let delta = 0

      if (pollIds.length) {
        const { data: opts } = await supabase
          .from('poll_options')
          .select('poll_id, sentiment_score, post_count, delta_24h')
          .in('poll_id', pollIds)

        if (opts?.length) {
          const total = opts.reduce((s, o) => s + (o.post_count || 0), 0)
          totalVoices = total
          const weighted = opts.reduce((s, o) => s + (o.sentiment_score || 50) * (o.post_count || 0), 0)
          sentiment = total > 0 ? Math.round(weighted / total) : 50
          delta = Math.round(opts.reduce((s, o) => s + (o.delta_24h || 0), 0) / opts.length * 10) / 10
        }
      }

      return {
        id: mon.id,
        title: mon.title,
        description: mon.description,
        color: mon.color || '#6b7280',
        platforms: mon.platforms,
        regions: mon.regions,
        keywords: mon.keywords,
        is_active: mon.is_active,
        pollCount: pollIds.length,
        sentiment,
        voices: totalVoices,
        delta_24h: delta,
        created_at: mon.created_at,
      }
    }),
  )

  return Response.json({ monitors: result })
}
