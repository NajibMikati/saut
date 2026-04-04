import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'
import { searchGoogleNewsRss } from '@/lib/rss-news'
import OpenAI from 'openai'

let _openai: OpenAI | null = null
function getOpenAI() {
  if (!_openai) _openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY, timeout: 20_000 })
  return _openai
}

async function getSearchQuery(topic: string): Promise<string> {
  try {
    const r = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0,
      max_tokens: 60,
      messages: [{
        role: 'system',
        content: 'Generate a Google News search query (3-6 words) that will find relevant news articles about this topic. Use the most specific, distinctive terms. Output ONLY the query, nothing else.',
      }, {
        role: 'user',
        content: topic,
      }],
    })
    return r.choices?.[0]?.message?.content?.trim() || topic
  } catch {
    return topic
  }
}

async function filterRelevant(topic: string, articles: { title: string; source: string }[]): Promise<Set<number>> {
  if (!articles.length) return new Set()
  try {
    const list = articles.map((a, i) => `${i}. [${a.source}] ${a.title}`).join('\n')
    const r = await getOpenAI().chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0,
      response_format: { type: 'json_object' },
      messages: [{
        role: 'system',
        content: 'You filter news articles for relevance to a given topic. Return JSON: { "relevant": [0, 2, 5] } with the indices of articles that are DIRECTLY about the topic. Be strict — only include articles that genuinely discuss or report on the specific subject.',
      }, {
        role: 'user',
        content: `Topic: "${topic}"\n\nArticles:\n${list}`,
      }],
    })
    const text = r.choices?.[0]?.message?.content
    if (!text) return new Set()
    const parsed = JSON.parse(text)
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
