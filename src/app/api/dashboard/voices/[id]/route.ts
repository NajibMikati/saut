import { auth } from '@clerk/nextjs/server'
import { createServiceClient } from '@/lib/supabase/server'

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const supabase = createServiceClient()

  const { data: voice, error } = await supabase
    .from('poll_voices')
    .select('*')
    .eq('id', id)
    .single()

  if (error || !voice) {
    return Response.json({ error: 'Voice not found' }, { status: 404 })
  }

  // Get related sources for this poll
  const { data: sources } = await supabase
    .from('poll_sources')
    .select('source_name, headline, url, favicon, stance, credibility, published_at')
    .eq('poll_id', voice.poll_id)
    .order('published_at', { ascending: false })
    .limit(5)

  // Get related audio sentiment
  const { data: audio } = await supabase
    .from('poll_audio_sentiment')
    .select('source_title, platform, overall_sentiment, positive_pct, negative_pct, neutral_pct')
    .eq('poll_id', voice.poll_id)
    .limit(3)

  // Get poll options for context
  const { data: options } = await supabase
    .from('poll_options')
    .select('name, percentage, sentiment_score, post_count')
    .eq('poll_id', voice.poll_id)

  // Get poll metadata
  const { data: poll } = await supabase
    .from('polls')
    .select('id, topic, category, region')
    .eq('id', voice.poll_id)
    .single()

  return Response.json({
    voice: {
      id: voice.id,
      pollId: voice.poll_id,
      platform: voice.platform,
      authorName: voice.author_name,
      authorHandle: voice.author_handle,
      authorAvatar: voice.author_avatar,
      content: voice.content,
      stance: voice.stance,
      engagement: voice.engagement,
      externalUrl: voice.external_url,
      postedAt: voice.posted_at,
    },
    poll: poll ? {
      id: poll.id,
      question: poll.topic,
      category: poll.category,
      region: poll.region,
    } : null,
    pollOptions: options ?? [],
    relatedSources: sources ?? [],
    audioAnalysis: audio ?? [],
  })
}
