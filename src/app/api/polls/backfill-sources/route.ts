import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { searchGoogleNewsRss } from '@/lib/rss-news'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  const { data: polls } = await supabase.from('polls').select('id, topic')
  if (!polls || polls.length === 0) {
    return NextResponse.json({ message: 'No polls found' })
  }

  let filled = 0
  for (const poll of polls) {
    const { count } = await supabase
      .from('poll_sources')
      .select('*', { count: 'exact', head: true })
      .eq('poll_id', poll.id)

    if ((count ?? 0) >= 3) continue

    try {
      const rssArticles = await searchGoogleNewsRss(poll.topic, 10)
      if (rssArticles.length === 0) continue

      const rows = rssArticles.map((a) => ({
        poll_id: poll.id,
        source_name: a.source,
        headline: a.title,
        url: a.url,
        stance: 'Neutral',
        credibility: 'HIGH CREDIBILITY',
        published_at: a.published_at,
      }))

      await supabase.from('poll_sources').insert(rows)
      filled++
    } catch { /* non-fatal */ }
  }

  return NextResponse.json({ success: true, polls_enriched: filled })
}
