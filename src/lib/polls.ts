import { createServerSupabaseClient } from './supabase'
import type { Poll, PollResult } from '@/types'

export async function getPolls(
  page = 0,
  limit = 20
): Promise<{ polls: Poll[]; total: number }> {
  const supabase = await createServerSupabaseClient()

  const from = page * limit
  const to = from + limit - 1

  const { data, error, count } = await supabase
    .from('polls')
    .select('id, topic, status, is_live, created_by, tier_required, sources, languages, created_at, updated_at', { count: 'exact' })
    .eq('status', 'active')
    .order('created_at', { ascending: false })
    .range(from, to)

  if (error) throw new Error(`Failed to fetch polls: ${error.message}`)

  return {
    polls: (data ?? []) as Poll[],
    total: count ?? 0,
  }
}

export async function getPoll(id: string): Promise<Poll | null> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('polls')
    .select('id, topic, status, is_live, created_by, tier_required, sources, languages, created_at, updated_at')
    .eq('id', id)
    .single()

  if (error) {
    if (error.code === 'PGRST116') return null
    throw new Error(`Failed to fetch poll: ${error.message}`)
  }

  return data as Poll
}

export async function getPollResult(pollId: string): Promise<PollResult | null> {
  const supabase = await createServerSupabaseClient()

  const { data: options, error: optError } = await supabase
    .from('poll_options')
    .select('name, percentage, post_count, delta_24h, keywords, sentiment_score')
    .eq('poll_id', pollId)
    .order('percentage', { ascending: false })

  if (optError) throw new Error(`Failed to fetch poll options: ${optError.message}`)

  const { data: posts, error: postError } = await supabase
    .from('poll_posts')
    .select('platform, text, author, engagement, url, language, created_at, option_name')
    .eq('poll_id', pollId)
    .order('engagement', { ascending: false })
    .range(0, 49)

  if (postError) throw new Error(`Failed to fetch poll posts: ${postError.message}`)

  if (!options || options.length === 0) return null

  const totalPosts = options.reduce((sum, o) => sum + (o.post_count ?? 0), 0)

  const pollOptions = options.map((o) => ({
    ...o,
    name: o.name as string,
    percentage: Number(o.percentage),
    post_count: o.post_count as number,
    delta_24h: Number(o.delta_24h),
    keywords: (o.keywords ?? []) as string[],
    sentiment_score: Number(o.sentiment_score),
    top_posts: (posts ?? [])
      .filter((p) => p.option_name === o.name)
      .slice(0, 5)
      .map((p) => ({
        platform: p.platform as 'reddit' | 'x' | 'youtube',
        text: p.text as string,
        author: p.author as string,
        engagement: p.engagement as number,
        url: p.url as string,
        language: p.language as string,
        created_at: p.created_at as string,
      })),
  }))

  return {
    poll_id: pollId,
    options: pollOptions,
    total_posts: totalPosts,
    bot_filter_pct: 0,
    platform_breakdown: {},
    geo_breakdown: {},
    language_breakdown: {},
    last_updated: new Date().toISOString(),
  } satisfies PollResult
}

export async function createPoll(
  topic: string,
  createdBy: string,
  tierRequired: 'free' | 'pro' | 'enterprise' = 'free',
  sources: string[] = ['reddit', 'x', 'youtube']
): Promise<Poll> {
  const supabase = await createServerSupabaseClient()

  const { data, error } = await supabase
    .from('polls')
    .insert({
      topic,
      created_by: createdBy,
      tier_required: tierRequired,
      sources,
      languages: ['en'],
      is_live: false,
    })
    .select('id, topic, status, is_live, created_by, tier_required, sources, languages, created_at, updated_at')
    .single()

  if (error) throw new Error(`Failed to create poll: ${error.message}`)

  return data as Poll
}
