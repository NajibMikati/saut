import { createClient } from '@supabase/supabase-js'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)

const POLL_NEWS_QUERIES: Record<string, string[]> = {
  'lb-electricity': ['Lebanon electricity reform 2025', 'Lebanon power grid plan'],
  'lb-deposits': ['Lebanon bank deposits restructuring', 'Lebanon IMF banking deal'],
  'lb-refugees': ['Syrian refugees Lebanon return', 'Lebanon refugee policy'],
  'lb-telecom': ['Lebanon telecom privatization', 'Lebanon internet infrastructure'],
  'lb-corruption': ['Lebanon anti-corruption reform', 'Lebanon judiciary investigation'],
  'us-tariffs': ['Trump tariffs 2026 economy', 'US trade tariffs impact'],
  'us-tiktok': ['TikTok ban United States', 'TikTok regulation security'],
  'ukraine-peace': ['Ukraine Russia peace negotiations', 'Ukraine ceasefire talks 2026'],
  'iran-nuclear': ['Iran nuclear program sanctions', 'Iran nuclear deal diplomacy'],
  'palestine-state': ['Palestine statehood recognition UN', 'Palestine member state'],
  'ai-jobs': ['AI automation jobs future', 'artificial intelligence employment'],
  'ai-regulation': ['AI regulation government policy', 'artificial intelligence safety legislation'],
  'social-media-health': ['social media mental health youth', 'social media children depression'],
  'inflation-2026': ['inflation global economy 2026', 'cost of living crisis'],
  'housing-crisis': ['housing crisis global solutions', 'affordable housing shortage'],
  'climate-2030': ['climate targets 2030 progress', 'climate change nations goals'],
  'remote-work': ['remote work future office', 'return to office trends'],
  'education-cost': ['university degree worth cost', 'higher education alternatives'],
  'saudi-vision': ['Saudi Vision 2030 progress', 'Saudi economy diversification'],
  'gulf-tech': ['Gulf states technology hub', 'UAE tech sector investment'],
}

function ext(xml: string, tag: string): string | null {
  return xml.match(new RegExp(`<${tag}[^>]*>(.*?)</${tag}>`, 's'))?.[1] ?? null
}

function resolveStance(headline: string): string {
  const lower = headline.toLowerCase()
  const negative = ['crisis', 'fail', 'collapse', 'threat', 'danger', 'problem', 'risk', 'warn', 'concern', 'fear', 'hurt', 'struggle', 'ban', 'reject']
  const positive = ['progress', 'success', 'growth', 'improve', 'reform', 'deal', 'agreement', 'boost', 'invest', 'opportunity', 'advance', 'achieve']
  if (negative.some(w => lower.includes(w))) return 'Critical'
  if (positive.some(w => lower.includes(w))) return 'Supportive'
  return 'Neutral'
}

function resolveCredibility(source: string): string {
  const high = ['reuters', 'bbc', 'new york times', 'nyt', 'guardian', 'washington post', 'associated press', 'ap news', 'bloomberg', 'cnbc', 'economist', 'financial times', 'cnn', 'npr', 'al jazeera', 'sky news', 'france24', 'abc news', 'nbc news', 'cbs news', 'politico', 'axios']
  const lower = source.toLowerCase()
  if (high.some(r => lower.includes(r))) return 'HIGH CREDIBILITY'
  return 'MODERATE CREDIBILITY'
}

async function searchGoogleNews(query: string): Promise<Array<{ title: string; url: string; source: string; date: string }>> {
  try {
    const r = await fetch(
      `https://news.google.com/rss/search?q=${encodeURIComponent(query)}&hl=en&gl=US&ceid=US:en`,
      { signal: AbortSignal.timeout(8000) },
    )
    if (!r.ok) return []
    const xml = await r.text()
    const items = xml.match(/<item>([\s\S]*?)<\/item>/g) ?? []

    return items.slice(0, 10).map(item => {
      const title = ext(item, 'title')?.replace(/<!\[CDATA\[|\]\]>/g, '').trim() ?? ''
      const link = ext(item, 'link')?.trim() ?? ''
      const source = ext(item, 'source')?.replace(/<!\[CDATA\[|\]\]>/g, '').trim() ?? 'News'
      const pub = ext(item, 'pubDate')?.trim() ?? new Date().toISOString()
      return { title, url: link, source, date: pub }
    }).filter(n => n.title.length > 20 && n.url.length > 10)
  } catch { return [] }
}

async function run() {
  let totalInserted = 0

  for (const [pollId, queries] of Object.entries(POLL_NEWS_QUERIES)) {
    const allNews: Array<{ title: string; url: string; source: string; date: string }> = []

    for (const q of queries) {
      const results = await searchGoogleNews(q)
      allNews.push(...results)
      await new Promise(r => setTimeout(r, 500))
    }

    // Dedup by title
    const seen = new Set<string>()
    const unique = allNews.filter(n => {
      const key = n.title.toLowerCase().slice(0, 60)
      if (seen.has(key)) return false
      seen.add(key)
      return true
    })

    const toInsert = unique.slice(0, 4)
    if (toInsert.length === 0) {
      console.log(`${pollId}: 0 news found`)
      continue
    }

    const rows = toInsert.map(n => {
      let domain = 'news.com'
      try { domain = new URL(n.url).hostname.replace('www.', '') } catch {}
      return {
        poll_id: pollId,
        source_name: n.source,
        headline: n.title.slice(0, 200),
        url: n.url,
        favicon: `https://www.google.com/s2/favicons?domain=${domain}&sz=32`,
        stance: resolveStance(n.title),
        credibility: resolveCredibility(n.source),
        published_at: new Date(n.date).toISOString(),
      }
    })

    const { error } = await sb.from('poll_sources').insert(rows)
    if (error) {
      console.error(`${pollId}: ${error.message}`)
    } else {
      console.log(`${pollId}: +${rows.length} sources (${rows.map(r => r.source_name).join(', ')})`)
      totalInserted += rows.length
    }
  }

  console.log(`\nTotal: ${totalInserted} sources across ${Object.keys(POLL_NEWS_QUERIES).length} polls`)
}

run().catch(e => console.error('FATAL:', e))
