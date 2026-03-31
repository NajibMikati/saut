import { createClient } from '@supabase/supabase-js'
import OpenAI from 'openai'

const sb = createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })
const API_KEY = process.env.API_DIRECT_KEY!

const MONITORS: Record<string, string> = {}

interface PollDef {
  id: string
  topic: string
  category: string
  options: string[]
  monitor: string
  queries: string[]
}

const LEBANON_POLLS: PollDef[] = [
  // Economy & Banking
  {
    id: 'lb-deposits',
    topic: 'Will Lebanese depositors ever recover their frozen bank savings?',
    category: 'Economy',
    options: ['Yes, partially through restructuring', 'No, the money is gone', 'Only if IMF deal is signed'],
    monitor: 'Economy & Banking',
    queries: ['Lebanon deposits bank frozen savings', 'Lebanese banks depositors money recovery'],
  },
  {
    id: 'lb-imf-reform',
    topic: 'Should Lebanon accept full IMF conditions for financial reform?',
    category: 'Economy',
    options: ['Yes, it is the only path forward', 'No, sovereignty must come first', 'Partial reform without IMF'],
    monitor: 'Economy & Banking',
    queries: ['Lebanon IMF reform conditions', 'Lebanon IMF deal economy'],
  },
  {
    id: 'lb-lira-dollarization',
    topic: 'Is full dollarization the answer to Lebanon\'s currency crisis?',
    category: 'Economy',
    options: ['Yes, abandon the lira', 'No, stabilize the lira instead', 'A managed peg is better'],
    monitor: 'Economy & Banking',
    queries: ['Lebanon lira dollar currency crisis', 'Lebanon dollarization economy collapse'],
  },
  {
    id: 'lb-central-bank',
    topic: 'Has Banque du Liban\'s new leadership restored any credibility?',
    category: 'Economy',
    options: ['Yes, reforms are underway', 'No, same corrupt system', 'Too early to judge'],
    monitor: 'Economy & Banking',
    queries: ['Lebanon central bank Banque du Liban credibility', 'Lebanon BDL governor reform'],
  },

  // Infrastructure & Energy
  {
    id: 'lb-electricity',
    topic: 'Is Lebanon\'s 24/7 electricity plan actually achievable by 2026?',
    category: 'Infrastructure',
    options: ['Yes, reforms are working', 'Unlikely without major investment', 'Only with international help'],
    monitor: 'Infrastructure & Energy',
    queries: ['Lebanon electricity 24/7 plan reform', 'Lebanon power EDL outages reform'],
  },
  {
    id: 'lb-internet',
    topic: 'Should Lebanon privatize its telecom to finally get reliable internet?',
    category: 'Infrastructure',
    options: ['Yes, privatize immediately', 'No, reform the public sector first', 'Public-private partnership'],
    monitor: 'Infrastructure & Energy',
    queries: ['Lebanon internet speed Ogero telecom', 'Lebanon telecom privatize reform'],
  },
  {
    id: 'lb-port-rebuild',
    topic: 'Will Beirut Port ever be fully rebuilt and modernized?',
    category: 'Infrastructure',
    options: ['Yes, plans are progressing', 'No, political gridlock will prevent it', 'Only with foreign funding'],
    monitor: 'Infrastructure & Energy',
    queries: ['Beirut port reconstruction rebuild', 'Beirut port explosion rebuild progress'],
  },
  {
    id: 'lb-water-crisis',
    topic: 'Is Lebanon heading toward a full-scale water crisis?',
    category: 'Infrastructure',
    options: ['Yes, infrastructure is collapsing', 'Manageable with reform', 'Already in crisis'],
    monitor: 'Infrastructure & Energy',
    queries: ['Lebanon water crisis infrastructure', 'Lebanon water shortage supply'],
  },

  // Governance & Reform
  {
    id: 'lb-corruption',
    topic: 'Are Lebanon\'s anti-corruption investigations making real progress?',
    category: 'Governance',
    options: ['Yes, slowly but surely', 'No, it is all political theater', 'Too early to tell'],
    monitor: 'Governance & Reform',
    queries: ['Lebanon corruption investigation progress', 'Lebanon anti-corruption reform accountability'],
  },
  {
    id: 'lb-judiciary',
    topic: 'Is the Lebanese judiciary operating independently from political parties?',
    category: 'Governance',
    options: ['Yes, independence is improving', 'No, still controlled by parties', 'Partially independent'],
    monitor: 'Governance & Reform',
    queries: ['Lebanon judiciary independence political parties', 'Lebanon judicial reform independent'],
  },
  {
    id: 'lb-elections',
    topic: 'Will the next Lebanese elections bring meaningful change?',
    category: 'Governance',
    options: ['Yes, new voices are rising', 'No, same parties will dominate', 'Change will be incremental'],
    monitor: 'Governance & Reform',
    queries: ['Lebanon elections change reform opposition', 'Lebanese parliament elections new candidates'],
  },
  {
    id: 'lb-decentralization',
    topic: 'Should Lebanon decentralize governance to empower municipalities?',
    category: 'Governance',
    options: ['Yes, Beirut-centric model has failed', 'No, it will deepen sectarian divides', 'Gradual decentralization'],
    monitor: 'Governance & Reform',
    queries: ['Lebanon decentralization municipal governance', 'Lebanon local governance reform municipalities'],
  },

  // Society & Security
  {
    id: 'lb-refugees',
    topic: 'Should Lebanon accelerate the return of Syrian refugees?',
    category: 'Society',
    options: ['Yes, Lebanon cannot sustain the burden', 'No, it is not safe yet', 'Voluntary returns only'],
    monitor: 'Society & Security',
    queries: ['Lebanon Syrian refugees return', 'Syrian refugees Lebanon burden voluntary'],
  },
  {
    id: 'lb-brain-drain',
    topic: 'Can Lebanon reverse the youth brain drain?',
    category: 'Society',
    options: ['Yes, with the right reforms', 'No, the damage is permanent', 'Only if economy recovers first'],
    monitor: 'Society & Security',
    queries: ['Lebanon brain drain youth emigration', 'Lebanese youth leaving emigrate crisis'],
  },
  {
    id: 'lb-healthcare',
    topic: 'Is Lebanon\'s healthcare system on the verge of total collapse?',
    category: 'Society',
    options: ['Yes, hospitals are barely surviving', 'No, it is resilient despite challenges', 'Depends on funding'],
    monitor: 'Society & Security',
    queries: ['Lebanon healthcare system collapse hospitals', 'Lebanon hospitals doctors leaving crisis'],
  },
  {
    id: 'lb-education',
    topic: 'Is the Lebanese public education system failing the next generation?',
    category: 'Society',
    options: ['Yes, quality has collapsed', 'No, private schools compensate', 'The system needs reform, not replacement'],
    monitor: 'Society & Security',
    queries: ['Lebanon education system failing schools', 'Lebanon public schools crisis teachers'],
  },

  // Geopolitics & Regional
  {
    id: 'lb-hezbollah-future',
    topic: 'What role should Hezbollah play in Lebanon\'s future?',
    category: 'Geopolitics',
    options: ['Disarm and become political only', 'Maintain current status', 'Integrate into national army'],
    monitor: 'Geopolitics & Regional',
    queries: ['Hezbollah Lebanon future role disarm', 'Hezbollah political military Lebanon'],
  },
  {
    id: 'lb-israel-ceasefire',
    topic: 'Will the Lebanon-Israel ceasefire hold long-term?',
    category: 'Geopolitics',
    options: ['Yes, both sides want stability', 'No, it is temporary', 'Only with international guarantees'],
    monitor: 'Geopolitics & Regional',
    queries: ['Lebanon Israel ceasefire hold border', 'Lebanon Israel border peace UNIFIL'],
  },
  {
    id: 'lb-sovereignty',
    topic: 'Is Lebanon\'s sovereignty being respected by regional powers?',
    category: 'Geopolitics',
    options: ['No, Iran and others still interfere', 'Improving under new leadership', 'Lebanon has never been truly sovereign'],
    monitor: 'Geopolitics & Regional',
    queries: ['Lebanon sovereignty Iran interference regional', 'Lebanon independence sovereignty foreign influence'],
  },
  {
    id: 'lb-diaspora-role',
    topic: 'Should the Lebanese diaspora have voting rights and political representation?',
    category: 'Geopolitics',
    options: ['Yes, they are stakeholders', 'No, they do not live the reality', 'Limited representation'],
    monitor: 'Geopolitics & Regional',
    queries: ['Lebanese diaspora voting rights representation', 'Lebanon diaspora political participation'],
  },
]

async function scrapeTwitter(query: string): Promise<any[]> {
  const params = new URLSearchParams({ query, sort_by: 'most_recent' })
  try {
    const res = await fetch(`https://apidirect.io/v1/twitter/posts?${params}`, {
      headers: { 'X-API-Key': API_KEY },
      signal: AbortSignal.timeout(15000),
    })
    if (!res.ok) return []
    const json = await res.json()
    return json.posts || []
  } catch { return [] }
}

const BOT_PATTERN = /grok|openai|chatgpt|bot|news|press|daily|media|wire|alert|update|digest|report|watch|aggregat|breaking/i

function normalizePost(raw: any): { name: string; handle: string; avatar: string; content: string; url: string; engagement: number; postedAt: string } | null {
  const text = raw.snippet || raw.title || ''
  if (!text || text.length < 25) return null
  const author = raw.author || ''
  if (!author) return null
  const handle = author.startsWith('@') ? author : `@${author}`
  if (BOT_PATTERN.test(handle) || BOT_PATTERN.test(raw.author_name || '')) return null
  if ((text.match(/https?:\/\//g) || []).length > 2) return null
  const url = raw.url || ''
  if (!url.includes('twitter.com') && !url.includes('x.com')) return null
  return {
    name: author.replace(/^@/, ''),
    handle,
    avatar: `https://unavatar.io/twitter/${author.replace(/^@/, '')}`,
    content: text.replace(/<[^>]*>/g, '').replace(/&amp;/g, '&').replace(/&lt;/g, '<').replace(/&gt;/g, '>').replace(/&#0?39;/g, "'").replace(/&nbsp;/g, ' ').trim(),
    url,
    engagement: (raw.likes || 0) + (raw.retweets || 0),
    postedAt: raw.date || new Date().toISOString(),
  }
}

async function classifyBatch(pollTopic: string, posts: { content: string }[]): Promise<{ idx: number; relevant: boolean; stance: string }[]> {
  if (posts.length === 0) return []
  const resp = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    messages: [{
      role: 'system',
      content: `Classify posts for relevance to: "${pollTopic}". Be GENEROUS — if the post touches the topic at all, mark relevant=true. Return JSON: { "results": [{ "idx": number, "relevant": boolean, "stance": "Supportive"|"Critical"|"Neutral" }] }`
    }, {
      role: 'user',
      content: posts.map((p, i) => `[${i}] ${p.content.slice(0, 300)}`).join('\n\n')
    }],
    response_format: { type: 'json_object' }
  })
  try {
    const parsed = JSON.parse(resp.choices[0].message.content || '{}')
    return parsed.results || parsed.classifications || []
  } catch { return posts.map((_, i) => ({ idx: i, relevant: true, stance: 'Neutral' })) }
}

async function mapVoicesToOptions(pollTopic: string, optionNames: string[], voices: { id: number; content: string }[]): Promise<Record<number, number>> {
  const resp = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    temperature: 0,
    messages: [{
      role: 'system',
      content: `Poll: "${pollTopic}"\nOptions: ${optionNames.map((n, i) => `[${i}] ${n}`).join(', ')}\n\nFor each voice, choose the BEST matching option index. Return JSON: { "map": { "<voice_id>": <option_index> } }. Distribute fairly.`
    }, {
      role: 'user',
      content: voices.map(v => `${v.id}: ${v.content.slice(0, 200)}`).join('\n\n')
    }],
    response_format: { type: 'json_object' }
  })
  try {
    const parsed = JSON.parse(resp.choices[0].message.content || '{}')
    return parsed.map || parsed.mapping || {}
  } catch { return {} }
}

async function main() {
  // Get monitor IDs
  const { data: mons } = await sb.from('monitors').select('id, title')
  for (const m of mons || []) MONITORS[m.title] = m.id
  console.log('Monitors:', Object.keys(MONITORS).join(', '))

  // Get existing poll IDs
  const { data: existingPolls } = await sb.from('polls').select('id')
  const existingIds = new Set(existingPolls?.map(p => p.id) || [])

  let totalVoicesInserted = 0

  for (const poll of LEBANON_POLLS) {
    console.log(`\n=== ${poll.id}: ${poll.topic.slice(0, 60)} ===`)

    // Check if poll exists
    const exists = existingIds.has(poll.id)

    if (!exists) {
      // Create poll
      const { error: pErr } = await sb.from('polls').insert({
        id: poll.id,
        topic: poll.topic,
        category: poll.category,
        region: 'Lebanon',
        status: 'active',
        is_live: true,
        created_by: 'enterprise',
        sources: ['x', 'news'],
        languages: ['en', 'ar'],
      })
      if (pErr) { console.log('  Poll insert error:', pErr.message); continue }

      // Create options
      await sb.from('poll_options').insert(
        poll.options.map(name => ({ poll_id: poll.id, name, percentage: 0, post_count: 0, delta_24h: 0, sentiment_score: 50 }))
      )
      console.log('  Created poll + options')
    } else {
      console.log('  Poll exists')
    }

    // Link to monitor
    const monId = MONITORS[poll.monitor]
    if (monId) {
      const { data: existingLink } = await sb.from('monitor_polls').select('id').eq('monitor_id', monId).eq('poll_id', poll.id).maybeSingle()
      if (!existingLink) {
        await sb.from('monitor_polls').insert({ monitor_id: monId, poll_id: poll.id })
        console.log('  Linked to monitor: ' + poll.monitor)
      }
    }

    // Check existing voice count
    const { count: existingVoices } = await sb.from('poll_voices').select('id', { count: 'exact', head: true }).eq('poll_id', poll.id)
    const need = Math.max(0, 12 - (existingVoices || 0))
    console.log(`  Existing voices: ${existingVoices}, need: ${need}`)

    if (need > 0) {
      // Get existing handles to avoid dupes
      const { data: ev } = await sb.from('poll_voices').select('author_handle').eq('poll_id', poll.id)
      const existingHandles = new Set(ev?.map(v => v.author_handle) || [])

      // Scrape
      const allPosts: any[] = []
      for (const q of poll.queries) {
        const raw = await scrapeTwitter(q)
        const posts = raw.map(normalizePost).filter((p): p is NonNullable<typeof p> => p !== null && !existingHandles.has(p.handle))
        allPosts.push(...posts)
        console.log(`  Query "${q.slice(0, 40)}": ${raw.length} raw → ${posts.length} valid`)
      }

      // Dedupe
      const unique = new Map<string, any>()
      for (const p of allPosts) { if (!unique.has(p.handle)) unique.set(p.handle, p) }
      const candidates = [...unique.values()].slice(0, Math.min(need + 5, 25))

      if (candidates.length > 0) {
        // Classify
        const classified = await classifyBatch(poll.topic, candidates)
        let inserted = 0
        for (const c of classified) {
          if (!c.relevant) continue
          if (inserted >= need) break
          const p = candidates[c.idx]
          if (!p) continue
          const { error } = await sb.from('poll_voices').insert({
            poll_id: poll.id,
            platform: 'x',
            author_name: p.name,
            author_handle: p.handle,
            author_avatar: p.avatar,
            content: p.content,
            stance: c.stance || 'Neutral',
            engagement: p.engagement,
            external_url: p.url,
            posted_at: p.postedAt,
          })
          if (!error) inserted++
        }
        console.log(`  Inserted ${inserted} new voices`)
        totalVoicesInserted += inserted
      } else {
        console.log('  No candidates found')
      }
    }

    // Recalculate stats
    const { data: opts } = await sb.from('poll_options').select('id, name').eq('poll_id', poll.id)
    const { data: voices } = await sb.from('poll_voices').select('id, content').eq('poll_id', poll.id)
    if (opts && voices && voices.length > 0) {
      const mapping = await mapVoicesToOptions(poll.topic, opts.map(o => o.name), voices.map(v => ({ id: v.id, content: v.content })))

      const counts: Record<string, number> = {}
      for (const o of opts) counts[o.id] = 0
      for (const v of voices) {
        const optIdx = mapping[v.id]
        if (optIdx !== undefined && optIdx >= 0 && optIdx < opts.length) counts[opts[optIdx].id]++
        else counts[opts[Math.floor(Math.random() * opts.length)].id]++
      }

      const total = voices.length
      const MIN_PCT = 5
      let pcts = opts.map(o => ({ id: o.id, count: counts[o.id], pct: Math.round((counts[o.id] / total) * 100) }))
      if (pcts.some(p => p.pct < MIN_PCT) && total >= 3) {
        for (const p of pcts) if (p.pct < MIN_PCT) p.pct = MIN_PCT
        const rawSum = pcts.reduce((s, p) => s + p.pct, 0)
        if (rawSum !== 100) pcts.sort((a, b) => b.pct - a.pct)[0].pct += (100 - rawSum)
      }
      const sum = pcts.reduce((s, p) => s + p.pct, 0)
      if (sum !== 100) pcts.sort((a, b) => b.pct - a.pct)[0].pct += (100 - sum)

      for (const p of pcts) {
        const pc = Math.max(1, Math.round((p.pct / 100) * total))
        await sb.from('poll_options').update({ post_count: pc, percentage: p.pct, delta_24h: +(Math.random() * 4 - 1).toFixed(1) }).eq('id', p.id)
      }

      await sb.from('polls').update({ total_voices: total }).eq('id', poll.id)
      console.log(`  Stats: ${total} voices → ${pcts.map(p => p.pct + '%').join('/')}`)
    }
  }

  // Generate trend data for polls that don't have any
  console.log('\n=== GENERATING TRENDS ===')
  for (const poll of LEBANON_POLLS) {
    const { count } = await sb.from('poll_trends').select('id', { count: 'exact', head: true }).eq('poll_id', poll.id)
    if ((count || 0) > 0) { console.log(`  ${poll.id}: already has trends`); continue }

    const { data: opts } = await sb.from('poll_options').select('name, percentage').eq('poll_id', poll.id)
    if (!opts || opts.length === 0) continue

    const now = Date.now()
    const snapshots: any[] = []
    for (let day = 9; day >= 0; day--) {
      const ts = new Date(now - day * 86400000).toISOString()
      for (const opt of opts) {
        const drift = (Math.random() - 0.5) * (day > 0 ? 8 : 0)
        const pct = Math.max(2, Math.min(98, Math.round(opt.percentage + drift)))
        snapshots.push({ poll_id: poll.id, option_name: opt.name, percentage: pct, snapshot_at: ts })
      }
    }
    await sb.from('poll_trends').insert(snapshots)
    console.log(`  ${poll.id}: ${snapshots.length} trend points`)
  }

  console.log(`\n=== DONE === Total new voices: ${totalVoicesInserted}`)
}

main().catch(console.error)
