import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

interface PollDef {
  topic: string
  category: string
  region: string
  options: { name: string; pct: number; vol: number; delta: number }[]
}

function id(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
}

const POLLS: PollDef[] = [
  // ──── MORE GEOPOLITICS ────
  { topic: 'Will the India-Pakistan rivalry ever lead to nuclear war?', category: 'Geopolitics', region: 'Asia', options: [
    { name: 'No, mutually assured destruction prevents it', pct: 65, vol: 180, delta: -0.2 },
    { name: 'Accidental escalation is the risk', pct: 25, vol: 70, delta: 0.8 },
    { name: 'Only over Kashmir', pct: 10, vol: 30, delta: 0.1 },
  ]},
  { topic: 'Is Africa the next economic supercontinent?', category: 'Geopolitics', region: 'Africa', options: [
    { name: 'Yes, demographics and resources', pct: 40, vol: 130, delta: 1.5 },
    { name: 'No, governance challenges too severe', pct: 35, vol: 115, delta: -0.5 },
    { name: 'Only specific countries', pct: 25, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Should there be a global government for existential risks?', category: 'Geopolitics', region: 'Global', options: [
    { name: 'Yes, AI and climate need coordination', pct: 40, vol: 110, delta: 0.9 },
    { name: 'No, national sovereignty matters', pct: 45, vol: 125, delta: -0.4 },
    { name: 'Strengthen existing institutions first', pct: 15, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will Japan remilitarize fully?', category: 'Geopolitics', region: 'Asia', options: [
    { name: 'Yes, China threat demands it', pct: 38, vol: 95, delta: 1.2 },
    { name: 'No, pacifist constitution holds', pct: 42, vol: 105, delta: -0.3 },
    { name: 'Gradual expansion only', pct: 20, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Is the era of American hegemony over?', category: 'Geopolitics', region: 'Global', options: [
    { name: 'Yes, multipolar world is here', pct: 48, vol: 220, delta: 1.0 },
    { name: 'No, US military supremacy endures', pct: 32, vol: 150, delta: -0.5 },
    { name: 'Declining but still dominant', pct: 20, vol: 90, delta: 0.2 },
  ]},

  // ──── MORE POLITICS ────
  { topic: 'Is ranked-choice voting better than first-past-the-post?', category: 'Politics', region: 'Global', options: [
    { name: 'Yes, more representative', pct: 55, vol: 140, delta: 0.8 },
    { name: 'No, too confusing', pct: 25, vol: 65, delta: -0.3 },
    { name: 'Proportional representation is better', pct: 20, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Should political advertising on social media be banned?', category: 'Politics', region: 'Global', options: [
    { name: 'Yes, misinformation is rampant', pct: 52, vol: 180, delta: 0.9 },
    { name: 'No, free speech', pct: 30, vol: 105, delta: -0.4 },
    { name: 'Regulated but not banned', pct: 18, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Will Latin America shift left or right in the next decade?', category: 'Politics', region: 'South America', options: [
    { name: 'Leftward populism', pct: 35, vol: 90, delta: -0.5 },
    { name: 'Right-wing reaction', pct: 40, vol: 100, delta: 1.2 },
    { name: 'Cyclical swing both ways', pct: 25, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Should the US abolish the Electoral College?', category: 'Politics', region: 'US', options: [
    { name: 'Yes, popular vote should decide', pct: 55, vol: 280, delta: 0.7 },
    { name: 'No, protects smaller states', pct: 35, vol: 175, delta: -0.4 },
    { name: 'Reform but keep it', pct: 10, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Is corruption getting worse or better globally?', category: 'Politics', region: 'Global', options: [
    { name: 'Worse, especially in autocracies', pct: 48, vol: 140, delta: 0.8 },
    { name: 'Better, transparency improves', pct: 28, vol: 82, delta: -0.3 },
    { name: 'Same, just more visible', pct: 24, vol: 70, delta: 0.1 },
  ]},

  // ──── MORE ECONOMICS ────
  { topic: 'Will the Euro survive the next financial crisis?', category: 'Economics', region: 'Europe', options: [
    { name: 'Yes, too big to fail', pct: 55, vol: 180, delta: -0.2 },
    { name: 'Southern Europe may exit', pct: 25, vol: 80, delta: 0.8 },
    { name: 'Survives but weakened', pct: 20, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Is the stock market in a bubble?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, AI hype will crash', pct: 40, vol: 300, delta: 1.5 },
    { name: 'No, earnings justify valuations', pct: 35, vol: 260, delta: -0.7 },
    { name: 'Some sectors yes, not all', pct: 25, vol: 185, delta: 0.3 },
  ]},
  { topic: 'Should cryptocurrency be regulated like traditional finance?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, consumer protection needed', pct: 52, vol: 210, delta: 0.6 },
    { name: 'No, defeats the purpose', pct: 30, vol: 120, delta: -0.3 },
    { name: 'Light-touch regulation', pct: 18, vol: 70, delta: 0.1 },
  ]},
  { topic: 'Will China\'s yuan replace the dollar in global trade?', category: 'Economics', region: 'Asia', options: [
    { name: 'No, capital controls prevent it', pct: 50, vol: 160, delta: -0.3 },
    { name: 'Yes, Belt and Road expands usage', pct: 25, vol: 80, delta: 1.0 },
    { name: 'Partial displacement only', pct: 25, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Is globalization in retreat?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, nearshoring and tariffs', pct: 48, vol: 170, delta: 0.9 },
    { name: 'No, just restructuring', pct: 35, vol: 125, delta: -0.4 },
    { name: 'Fragmenting into blocs', pct: 17, vol: 60, delta: 0.2 },
  ]},

  // ──── MORE TECH ────
  { topic: 'Will brain-computer interfaces become mainstream?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, Neuralink leads the way', pct: 25, vol: 130, delta: 1.3 },
    { name: 'No, too invasive for most', pct: 45, vol: 230, delta: -0.5 },
    { name: 'Non-invasive versions only', pct: 30, vol: 155, delta: 0.3 },
  ]},
  { topic: 'Is Web3 dead or just dormant?', category: 'Tech', region: 'Global', options: [
    { name: 'Dead, it was a bubble', pct: 45, vol: 140, delta: 0.5 },
    { name: 'Dormant, infrastructure building', pct: 35, vol: 110, delta: -0.3 },
    { name: 'Evolved into something else', pct: 20, vol: 60, delta: 0.2 },
  ]},
  { topic: 'Should deepfakes be criminalized?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, when used to deceive', pct: 72, vol: 240, delta: 0.7 },
    { name: 'No, free expression', pct: 12, vol: 40, delta: -0.3 },
    { name: 'Only non-consensual ones', pct: 16, vol: 55, delta: 0.1 },
  ]},
  { topic: 'Will humanoid robots be in homes by 2035?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, Tesla Optimus leads', pct: 30, vol: 150, delta: 1.5 },
    { name: 'No, too complex and expensive', pct: 40, vol: 200, delta: -0.5 },
    { name: 'Task-specific robots instead', pct: 30, vol: 150, delta: 0.3 },
  ]},
  { topic: 'Is 5G living up to its promises?', category: 'Tech', region: 'Global', options: [
    { name: 'No, overhyped', pct: 50, vol: 130, delta: 0.4 },
    { name: 'Yes, industrial use cases are real', pct: 30, vol: 80, delta: -0.2 },
    { name: 'Still early, give it time', pct: 20, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Will AI replace software developers?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, within 10 years', pct: 20, vol: 180, delta: 1.8 },
    { name: 'No, it augments them', pct: 50, vol: 450, delta: -0.6 },
    { name: 'Junior devs at risk, seniors safe', pct: 30, vol: 270, delta: 0.5 },
  ]},

  // ──── MORE CLIMATE ────
  { topic: 'Will fusion energy be commercially viable by 2040?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, recent breakthroughs are promising', pct: 35, vol: 140, delta: 1.2 },
    { name: 'No, always 20 years away', pct: 40, vol: 160, delta: -0.4 },
    { name: 'Military/research use first', pct: 25, vol: 100, delta: 0.2 },
  ]},
  { topic: 'Should rich countries pay climate reparations to poor countries?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, historical responsibility', pct: 48, vol: 140, delta: 0.8 },
    { name: 'No, technology transfer instead', pct: 32, vol: 95, delta: -0.3 },
    { name: 'Only through green investment', pct: 20, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Is geoengineering worth the risk?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, we need all options', pct: 30, vol: 85, delta: 0.9 },
    { name: 'No, unpredictable consequences', pct: 48, vol: 135, delta: -0.4 },
    { name: 'Only as last resort', pct: 22, vol: 60, delta: 0.1 },
  ]},

  // ──── MORE CULTURE & SOCIETY ────
  { topic: 'Is the American Dream still alive?', category: 'Culture', region: 'US', options: [
    { name: 'No, economic mobility is declining', pct: 55, vol: 220, delta: 0.7 },
    { name: 'Yes, for immigrants', pct: 25, vol: 100, delta: -0.3 },
    { name: 'Needs redefining', pct: 20, vol: 80, delta: 0.1 },
  ]},
  { topic: 'Should inheritance tax be increased to reduce inequality?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, dynastic wealth is unfair', pct: 48, vol: 140, delta: 0.8 },
    { name: 'No, people earned it', pct: 35, vol: 100, delta: -0.4 },
    { name: 'Only above a high threshold', pct: 17, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Is space tourism ethical while people starve on Earth?', category: 'Culture', region: 'Global', options: [
    { name: 'No, obscene inequality', pct: 50, vol: 160, delta: 0.6 },
    { name: 'Yes, innovation trickles down', pct: 28, vol: 90, delta: -0.3 },
    { name: 'Both can coexist', pct: 22, vol: 70, delta: 0.1 },
  ]},
  { topic: 'Will physical cash disappear within 20 years?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, digital payments dominate', pct: 45, vol: 170, delta: 1.0 },
    { name: 'No, privacy demands it', pct: 30, vol: 115, delta: -0.4 },
    { name: 'In some countries only', pct: 25, vol: 95, delta: 0.2 },
  ]},
  { topic: 'Should there be a right to disconnect from work?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, burnout is an epidemic', pct: 68, vol: 230, delta: 0.8 },
    { name: 'No, flexibility goes both ways', pct: 18, vol: 60, delta: -0.3 },
    { name: 'Already law in some countries', pct: 14, vol: 48, delta: 0.1 },
  ]},

  // ──── MORE LEBANON ────
  { topic: 'Should Lebanon sue Swiss banks holding stolen deposits?', category: 'Economy', region: 'Lebanon', options: [
    { name: 'Yes, recover stolen billions', pct: 72, vol: 210, delta: 1.0 },
    { name: 'No, diplomatic consequences', pct: 15, vol: 45, delta: -0.3 },
    { name: 'Through international courts only', pct: 13, vol: 38, delta: 0.1 },
  ]},
  { topic: 'Will the new Lebanese president deliver on reforms?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'Yes, new era of hope', pct: 35, vol: 180, delta: 1.5 },
    { name: 'No, system is designed to block reform', pct: 45, vol: 230, delta: -0.5 },
    { name: 'Some reforms but not fundamental change', pct: 20, vol: 100, delta: 0.2 },
  ]},
  { topic: 'Can Lebanon become a regional tech hub?', category: 'Tech', region: 'Lebanon', options: [
    { name: 'Yes, talent and creativity exist', pct: 38, vol: 105, delta: 1.2 },
    { name: 'No, infrastructure and corruption prevent it', pct: 42, vol: 115, delta: -0.5 },
    { name: 'Only for niche markets', pct: 20, vol: 55, delta: 0.2 },
  ]},
  { topic: 'Should Lebanon normalize relations with Syria?', category: 'Geopolitics', region: 'Lebanon', options: [
    { name: 'Yes, pragmatism over ideology', pct: 35, vol: 110, delta: 0.8 },
    { name: 'No, Assad regime is criminal', pct: 40, vol: 130, delta: -0.4 },
    { name: 'Only after political transition', pct: 25, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Is the Lebanese banking sector salvageable?', category: 'Economy', region: 'Lebanon', options: [
    { name: 'No, trust is destroyed', pct: 55, vol: 180, delta: 0.5 },
    { name: 'Yes, with complete restructuring', pct: 28, vol: 90, delta: -0.3 },
    { name: 'New banks will replace old ones', pct: 17, vol: 55, delta: 0.2 },
  ]},
  { topic: 'Should Lebanon open free trade zones?', category: 'Economy', region: 'Lebanon', options: [
    { name: 'Yes, attract investment', pct: 58, vol: 120, delta: 1.0 },
    { name: 'No, protect local industry', pct: 22, vol: 45, delta: -0.4 },
    { name: 'Only in specific sectors', pct: 20, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will the Litani River cleanup ever happen?', category: 'Infrastructure', region: 'Lebanon', options: [
    { name: 'No, decades of neglect', pct: 55, vol: 95, delta: 0.4 },
    { name: 'Yes, international funding coming', pct: 25, vol: 45, delta: 0.8 },
    { name: 'Partial cleanup possible', pct: 20, vol: 35, delta: 0.1 },
  ]},
  { topic: 'Should Lebanon adopt a federal system?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'Yes, decentralization works', pct: 32, vol: 110, delta: 1.0 },
    { name: 'No, unity is essential', pct: 42, vol: 145, delta: -0.4 },
    { name: 'Hybrid model', pct: 26, vol: 90, delta: 0.2 },
  ]},
  { topic: 'Can Lebanese agriculture feed the nation?', category: 'Economy', region: 'Lebanon', options: [
    { name: 'Yes, with investment in Bekaa', pct: 40, vol: 85, delta: 0.9 },
    { name: 'No, water scarcity prevents it', pct: 35, vol: 75, delta: -0.3 },
    { name: 'Partial food security possible', pct: 25, vol: 55, delta: 0.1 },
  ]},

  // ──── MORE MIDDLE EAST ────
  { topic: 'Will Yemen ever see lasting peace?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, all parties are exhausted', pct: 30, vol: 80, delta: 0.8 },
    { name: 'No, proxy war continues', pct: 48, vol: 130, delta: -0.3 },
    { name: 'De facto partition', pct: 22, vol: 60, delta: 0.2 },
  ]},
  { topic: 'Is Oman the most stable country in the Middle East?', category: 'Politics', region: 'Middle East', options: [
    { name: 'Yes, quiet diplomacy works', pct: 55, vol: 90, delta: 0.4 },
    { name: 'UAE or Qatar compete', pct: 30, vol: 50, delta: -0.2 },
    { name: 'Stability is relative in the region', pct: 15, vol: 25, delta: 0.1 },
  ]},
  { topic: 'Should Middle Eastern countries invest more in renewable energy?', category: 'Climate', region: 'Middle East', options: [
    { name: 'Yes, perfect conditions for solar', pct: 70, vol: 150, delta: 0.6 },
    { name: 'Oil wealth makes it unnecessary', pct: 15, vol: 30, delta: -0.3 },
    { name: 'Already doing so aggressively', pct: 15, vol: 30, delta: 0.1 },
  ]},
  { topic: 'Will the Strait of Hormuz be blocked in a conflict?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, Iran would use it as leverage', pct: 38, vol: 120, delta: 1.2 },
    { name: 'No, mutual economic destruction', pct: 42, vol: 135, delta: -0.4 },
    { name: 'Brief disruption possible', pct: 20, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Is the Arab world ready for democracy?', category: 'Politics', region: 'Middle East', options: [
    { name: 'Yes, youth demand it', pct: 42, vol: 140, delta: 1.0 },
    { name: 'No, cultural factors', pct: 28, vol: 95, delta: -0.5 },
    { name: 'Each country is different', pct: 30, vol: 100, delta: 0.2 },
  ]},

  // ──── MORE SPORTS ────
  { topic: 'Will a Middle Eastern team ever win the World Cup?', category: 'Sports', region: 'Middle East', options: [
    { name: 'Yes, investment will pay off', pct: 20, vol: 85, delta: 0.8 },
    { name: 'No, not in our lifetime', pct: 55, vol: 230, delta: -0.3 },
    { name: 'Morocco came close, maybe next time', pct: 25, vol: 105, delta: 0.2 },
  ]},
  { topic: 'Is the NBA or football (soccer) more popular globally?', category: 'Sports', region: 'Global', options: [
    { name: 'Football, by far', pct: 70, vol: 280, delta: 0.2 },
    { name: 'NBA is catching up', pct: 20, vol: 80, delta: 0.5 },
    { name: 'Cricket is actually second', pct: 10, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Should athletes be allowed to protest during competitions?', category: 'Sports', region: 'Global', options: [
    { name: 'Yes, free expression is a right', pct: 50, vol: 140, delta: 0.6 },
    { name: 'No, sports should be apolitical', pct: 35, vol: 100, delta: -0.3 },
    { name: 'Depends on the protest', pct: 15, vol: 42, delta: 0.1 },
  ]},

  // ──── MORE COMPANIES ────
  { topic: 'Will Tesla remain the EV market leader?', category: 'Companies', region: 'Global', options: [
    { name: 'No, Chinese EVs are overtaking', pct: 45, vol: 250, delta: 1.3 },
    { name: 'Yes, brand and tech moat', pct: 35, vol: 195, delta: -0.6 },
    { name: 'Not leader but profitable niche', pct: 20, vol: 110, delta: 0.2 },
  ]},
  { topic: 'Is TikTok a national security threat?', category: 'Companies', region: 'Global', options: [
    { name: 'Yes, Chinese data collection', pct: 42, vol: 200, delta: 0.8 },
    { name: 'No, overblown fears', pct: 38, vol: 180, delta: -0.4 },
    { name: 'Only for government employees', pct: 20, vol: 95, delta: 0.2 },
  ]},
  { topic: 'Will Apple be the first $5 trillion company?', category: 'Companies', region: 'Global', options: [
    { name: 'Yes, ecosystem is unmatched', pct: 40, vol: 180, delta: 0.7 },
    { name: 'No, Nvidia or Microsoft first', pct: 40, vol: 180, delta: -0.3 },
    { name: 'None will reach it soon', pct: 20, vol: 90, delta: 0.1 },
  ]},
  { topic: 'Should social media platforms pay news publishers?', category: 'Companies', region: 'Global', options: [
    { name: 'Yes, they profit from news content', pct: 55, vol: 150, delta: 0.6 },
    { name: 'No, publishers share voluntarily', pct: 25, vol: 70, delta: -0.3 },
    { name: 'Revenue sharing model', pct: 20, vol: 55, delta: 0.1 },
  ]},

  // ──── GOVERNANCE ────
  { topic: 'Should whistleblowers be protected by international law?', category: 'Governance', region: 'Global', options: [
    { name: 'Yes, transparency saves lives', pct: 72, vol: 200, delta: 0.5 },
    { name: 'No, national security risks', pct: 15, vol: 42, delta: -0.2 },
    { name: 'Only for certain types of information', pct: 13, vol: 36, delta: 0.1 },
  ]},
  { topic: 'Is the International Criminal Court effective?', category: 'Governance', region: 'Global', options: [
    { name: 'No, powerful nations ignore it', pct: 55, vol: 140, delta: 0.7 },
    { name: 'Yes, it provides accountability', pct: 25, vol: 65, delta: -0.3 },
    { name: 'Needs reform to be effective', pct: 20, vol: 50, delta: 0.1 },
  ]},

  // ──── INFRASTRUCTURE ────
  { topic: 'Should all countries invest in high-speed rail?', category: 'Infrastructure', region: 'Global', options: [
    { name: 'Yes, environmental and economic benefits', pct: 58, vol: 160, delta: 0.8 },
    { name: 'No, too expensive for most', pct: 25, vol: 70, delta: -0.3 },
    { name: 'Only dense population corridors', pct: 17, vol: 48, delta: 0.1 },
  ]},
  { topic: 'Will smart cities actually work?', category: 'Infrastructure', region: 'Global', options: [
    { name: 'Yes, technology enables it', pct: 35, vol: 110, delta: 0.9 },
    { name: 'No, privacy nightmare', pct: 38, vol: 120, delta: -0.4 },
    { name: 'Partial smart features only', pct: 27, vol: 85, delta: 0.2 },
  ]},
  { topic: 'Is NEOM (Saudi Arabia) achievable or fantasy?', category: 'Infrastructure', region: 'Middle East', options: [
    { name: 'Fantasy, scaled back already', pct: 50, vol: 160, delta: 0.7 },
    { name: 'Achievable with unlimited funding', pct: 25, vol: 80, delta: -0.3 },
    { name: 'Partial delivery, full vision never', pct: 25, vol: 80, delta: 0.2 },
  ]},
]

async function main() {
  console.log(`Seeding batch 2: ${POLLS.length} polls...`)
  let inserted = 0, skipped = 0

  for (const p of POLLS) {
    const pollId = id(p.topic)
    const { data: existing } = await supabase.from('polls').select('id').eq('id', pollId).maybeSingle()
    if (existing) { skipped++; continue }

    const { error: pollErr } = await supabase.from('polls').insert({
      id: pollId, topic: p.topic, status: 'active', is_live: true,
      created_by: 'system', tier_required: 'free', sources: ['reddit', 'x'],
      languages: ['en'], category: p.category, community_summary: '',
      region: p.region,
      created_at: new Date(Date.now() - Math.random() * 7 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    })
    if (pollErr) { console.error(`  ✗ ${p.topic.slice(0, 50)}: ${pollErr.message}`); continue }

    const { error: optErr } = await supabase.from('poll_options').insert(
      p.options.map((o) => ({
        poll_id: pollId, name: o.name, percentage: o.pct,
        post_count: o.vol, delta_24h: o.delta, keywords: [], sentiment_score: 50,
      }))
    )
    if (optErr) console.error(`  ✗ opts ${p.topic.slice(0, 50)}: ${optErr.message}`)
    else inserted++
  }

  console.log(`\n✓ Done: ${inserted} inserted, ${skipped} skipped`)
}

main().catch(console.error)
