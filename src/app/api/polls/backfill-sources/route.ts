import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { searchGoogleNewsRss } from '@/lib/rss-news'
import Anthropic from '@anthropic-ai/sdk'

let _anthropic: Anthropic | null = null
function getAnthropic() {
  if (!_anthropic) _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
  return _anthropic
}

async function callClaude(system: string, user: string, maxTokens = 512): Promise<string> {
  const msg = await getAnthropic().messages.create({
    model: 'claude-haiku-4-5-20251001',
    max_tokens: maxTokens,
    temperature: 0.3,
    system,
    messages: [{ role: 'user', content: user }],
  })
  return msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim()
}

function stripFences(s: string): string {
  return s.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
}

async function getSearchQuery(topic: string): Promise<string> {
  try {
    const text = await callClaude(
      'Generate a Google News search query (3-6 words) that will find relevant news articles about this topic. Use the most specific, distinctive terms. Output ONLY the query, nothing else.',
      topic,
      60,
    )
    return text || topic
  } catch {
    return topic
  }
}

async function filterRelevant(topic: string, articles: { title: string; source: string }[]): Promise<Set<number>> {
  if (!articles.length) return new Set()
  try {
    const list = articles.map((a, i) => `${i}. [${a.source}] ${a.title}`).join('\n')
    const text = await callClaude(
      'You filter news articles for relevance to a given topic. Return JSON: { "relevant": [0, 2, 5] } with the indices of articles that are DIRECTLY about the topic. Be strict — only include articles that genuinely discuss or report on the specific subject. Output only the JSON, no prose.',
      `Topic: "${topic}"\n\nArticles:\n${list}`,
      512,
    )
    if (!text) return new Set()
    const parsed = JSON.parse(stripFences(text))
    return new Set((parsed.relevant || []) as number[])
  } catch {
    return new Set()
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()

  const body = await req.json().catch(() => ({}))
  const clearFirst = body.clear === true

  if (clearFirst) {
    await supabase.from('poll_sources').delete().neq('poll_id', '')
  }

  const { data: polls } = await supabase.from('polls').select('id, topic')
  if (!polls || polls.length === 0) {
    return NextResponse.json({ message: 'No polls found' })
  }

  let filled = 0
  let totalSources = 0
  const details: string[] = []

  for (const poll of polls) {
    if (!clearFirst) {
      const { count } = await supabase
        .from('poll_sources')
        .select('*', { count: 'exact', head: true })
        .eq('poll_id', poll.id)
      if ((count ?? 0) >= 3) continue
    }

    try {
      const query = await getSearchQuery(poll.topic)

      const rssArticles = await searchGoogleNewsRss(query, 15)
      if (rssArticles.length === 0) {
        details.push(`${poll.topic.slice(0, 40)}: 0 RSS results for "${query}"`)
        continue
      }

      const relevantIndices = await filterRelevant(
        poll.topic,
        rssArticles.map(a => ({ title: a.title, source: a.source })),
      )

      const relevant = rssArticles.filter((_, i) => relevantIndices.has(i)).slice(0, 6)
      if (!relevant.length) {
        details.push(`${poll.topic.slice(0, 40)}: ${rssArticles.length} RSS, 0 relevant for "${query}"`)
        continue
      }

      const { data: existing } = await supabase
        .from('poll_sources')
        .select('headline')
        .eq('poll_id', poll.id)
      const existingHeadlines = new Set((existing ?? []).map(s => s.headline?.toLowerCase()))

      const rows = relevant
        .filter(a => !existingHeadlines.has(a.title.toLowerCase()))
        .map((a) => ({
          poll_id: poll.id,
          source_name: a.source,
          headline: a.title,
          url: a.url,
          stance: 'Neutral',
          credibility: 'HIGH CREDIBILITY',
          published_at: a.published_at,
          favicon: `https://www.google.com/s2/favicons?domain=${(() => { try { return new URL(a.url).hostname } catch { return 'news.google.com' } })()}&sz=32`,
        }))

      if (rows.length) {
        await supabase.from('poll_sources').insert(rows)
        totalSources += rows.length
      }
      filled++
      details.push(`${poll.topic.slice(0, 40)}: +${rows.length} sources (query: "${query}")`)
    } catch (e) {
      details.push(`${poll.topic.slice(0, 40)}: ERROR ${e instanceof Error ? e.message : ''}`)
    }
  }

  return NextResponse.json({ success: true, polls_enriched: filled, total_sources: totalSources, details })
}
