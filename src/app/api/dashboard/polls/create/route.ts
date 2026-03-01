import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function POST(req: Request) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const body = await req.json()
  const { question, options, category, region, monitorId, setAlert } = body as {
    question: string
    options: string[]
    category: string
    region: string
    monitorId?: string
    setAlert?: boolean
  }

  if (!question || !options?.length || options.length < 2) {
    return Response.json({ error: 'Question and at least 2 options are required' }, { status: 400 })
  }

  const supabase = createServiceClient()

  // Get workspace
  const { data: workspace } = await supabase
    .from('workspaces')
    .select('id')
    .eq('user_id', userId)
    .single()

  if (!workspace) {
    return Response.json({ error: 'No workspace found' }, { status: 404 })
  }

  const slug = question
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/(^-|-$)/g, '')
    .slice(0, 80)

  // Create poll
  const { data: poll, error: pollError } = await supabase
    .from('polls')
    .insert({
      id: slug,
      topic: question,
      category: category || 'Politics',
      region: region || 'Lebanon',
      status: 'active',
      is_live: true,
      created_by: userId,
      tier_required: 'enterprise',
      sources: ['reddit', 'x', 'news'],
      languages: ['en', 'ar'],
    })
    .select()
    .single()

  if (pollError) {
    return Response.json({ error: pollError.message }, { status: 400 })
  }

  // Create options
  const optionRows = options.map((name: string) => ({
    poll_id: slug,
    name,
    percentage: 0,
    post_count: 0,
    delta_24h: 0,
    sentiment_score: 50,
  }))
  await supabase.from('poll_options').insert(optionRows)

  // Link to monitor
  if (monitorId) {
    await supabase.from('monitor_polls').insert({
      monitor_id: monitorId,
      poll_id: slug,
      relevance_score: 1.0,
    })
  }

  // Auto-create velocity alert
  if (setAlert) {
    await supabase.from('alerts').insert({
      workspace_id: workspace.id,
      monitor_id: monitorId ?? null,
      type: 'velocity_spike',
      threshold: 2.0,
      channel: 'email',
      is_active: true,
    })
  }

  // Star it
  await supabase.from('enterprise_watchlist').upsert(
    { workspace_id: workspace.id, poll_id: slug },
    { onConflict: 'workspace_id,poll_id' },
  )

  return Response.json({ poll, slug })
}
