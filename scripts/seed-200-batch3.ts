import { createClient } from '@supabase/supabase-js'

const supabase = createClient(
  process.env.NEXT_PUBLIC_SUPABASE_URL!,
  process.env.SUPABASE_SERVICE_ROLE_KEY!
)

function id(topic: string): string {
  return topic.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '').slice(0, 80)
}

interface PollDef {
  topic: string; category: string; region: string
  options: { name: string; pct: number; vol: number; delta: number }[]
}

const POLLS: PollDef[] = [
  { topic: 'Will the Panama Canal be expanded again?', category: 'Infrastructure', region: 'South America', options: [
    { name: 'Yes, demand requires it', pct: 45, vol: 90, delta: 0.6 },
    { name: 'No, alternative routes emerging', pct: 35, vol: 70, delta: -0.3 },
    { name: 'Drought issues may prevent it', pct: 20, vol: 40, delta: 0.2 },
  ]},
  { topic: 'Should the death penalty be abolished worldwide?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, it is barbaric', pct: 55, vol: 200, delta: 0.7 },
    { name: 'No, some crimes deserve it', pct: 35, vol: 130, delta: -0.4 },
    { name: 'Only for non-violent crimes', pct: 10, vol: 35, delta: 0.1 },
  ]},
  { topic: 'Will synthetic biology create new pandemics?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, bioterrorism risk is growing', pct: 35, vol: 120, delta: 1.2 },
    { name: 'No, safeguards will prevent it', pct: 40, vol: 140, delta: -0.4 },
    { name: 'Accidental release is the risk', pct: 25, vol: 85, delta: 0.3 },
  ]},
  { topic: 'Is the global food system heading for collapse?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, climate change and soil degradation', pct: 42, vol: 150, delta: 0.9 },
    { name: 'No, technology will adapt', pct: 33, vol: 120, delta: -0.4 },
    { name: 'Regional famines but not global collapse', pct: 25, vol: 90, delta: 0.2 },
  ]},
  { topic: 'Should the Olympics be held in one permanent location?', category: 'Sports', region: 'Global', options: [
    { name: 'Yes, less waste and corruption', pct: 50, vol: 170, delta: 0.8 },
    { name: 'No, rotation builds global unity', pct: 35, vol: 120, delta: -0.3 },
    { name: 'Rotate among 5 preselected cities', pct: 15, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Will Africa leapfrog traditional banking with mobile money?', category: 'Economics', region: 'Africa', options: [
    { name: 'Yes, M-Pesa proved it works', pct: 60, vol: 130, delta: 1.0 },
    { name: 'No, regulation holds it back', pct: 22, vol: 48, delta: -0.3 },
    { name: 'Already happening', pct: 18, vol: 40, delta: 0.2 },
  ]},
  { topic: 'Is the Sahel becoming the next Afghanistan?', category: 'Geopolitics', region: 'Africa', options: [
    { name: 'Yes, terrorism is spreading', pct: 45, vol: 110, delta: 1.3 },
    { name: 'No, different dynamics', pct: 30, vol: 75, delta: -0.4 },
    { name: 'Worse in some ways', pct: 25, vol: 60, delta: 0.2 },
  ]},
  { topic: 'Will remote work remain permanent post-pandemic?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, hybrid is the new normal', pct: 55, vol: 280, delta: 0.5 },
    { name: 'No, back to office is winning', pct: 28, vol: 145, delta: -0.3 },
    { name: 'Industry dependent', pct: 17, vol: 85, delta: 0.1 },
  ]},
  { topic: 'Should there be a global wealth tax?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, fund development', pct: 48, vol: 160, delta: 0.8 },
    { name: 'No, capital flight', pct: 32, vol: 105, delta: -0.4 },
    { name: 'Only coordinated among G20', pct: 20, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Is Venezuela recovering or collapsing further?', category: 'Politics', region: 'South America', options: [
    { name: 'Collapsing, no end in sight', pct: 50, vol: 100, delta: 0.5 },
    { name: 'Slight recovery in oil sector', pct: 30, vol: 60, delta: -0.2 },
    { name: 'Depends on political change', pct: 20, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will there be a US-China trade deal in 2026?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, both sides need stability', pct: 30, vol: 180, delta: 1.0 },
    { name: 'No, decoupling continues', pct: 48, vol: 290, delta: -0.5 },
    { name: 'Mini deal on specific sectors', pct: 22, vol: 130, delta: 0.3 },
  ]},
  { topic: 'Should autonomous weapons be banned by treaty?', category: 'Geopolitics', region: 'Global', options: [
    { name: 'Yes, machines should not decide who dies', pct: 65, vol: 190, delta: 0.6 },
    { name: 'No, military advantage too great', pct: 20, vol: 58, delta: -0.3 },
    { name: 'Regulated but not banned', pct: 15, vol: 44, delta: 0.1 },
  ]},
  { topic: 'Is Ethiopia the next economic tiger of Africa?', category: 'Economics', region: 'Africa', options: [
    { name: 'Yes, massive potential', pct: 35, vol: 80, delta: 1.2 },
    { name: 'No, internal conflicts hold it back', pct: 40, vol: 92, delta: -0.4 },
    { name: 'Growth in select sectors', pct: 25, vol: 58, delta: 0.2 },
  ]},
  { topic: 'Will the debt crisis hit emerging markets hard?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, sovereign defaults coming', pct: 42, vol: 140, delta: 1.0 },
    { name: 'No, IMF will intervene', pct: 30, vol: 100, delta: -0.4 },
    { name: 'Only the most vulnerable', pct: 28, vol: 95, delta: 0.2 },
  ]},
  { topic: 'Should organ selling be legal to solve shortages?', category: 'Society', region: 'Global', options: [
    { name: 'No, exploits the poor', pct: 55, vol: 120, delta: -0.2 },
    { name: 'Yes, saves lives', pct: 25, vol: 55, delta: 0.8 },
    { name: 'Regulated donation incentives only', pct: 20, vol: 44, delta: 0.1 },
  ]},
  { topic: 'Will antibiotic resistance cause the next pandemic?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, superbugs are evolving', pct: 48, vol: 160, delta: 0.9 },
    { name: 'No, new drugs are being developed', pct: 28, vol: 95, delta: -0.3 },
    { name: 'Serious but not pandemic-level', pct: 24, vol: 80, delta: 0.1 },
  ]},
  { topic: 'Should countries offer citizenship for investment?', category: 'Governance', region: 'Global', options: [
    { name: 'No, citizenship should not be for sale', pct: 55, vol: 130, delta: 0.5 },
    { name: 'Yes, brings capital and talent', pct: 28, vol: 65, delta: -0.3 },
    { name: 'Only with strict vetting', pct: 17, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Is the United Nations obsolete?', category: 'Governance', region: 'Global', options: [
    { name: 'Yes, it cannot enforce anything', pct: 45, vol: 180, delta: 0.8 },
    { name: 'No, diplomacy channel matters', pct: 35, vol: 140, delta: -0.3 },
    { name: 'Needs radical reform', pct: 20, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Will 3D printing revolutionize housing?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, affordable homes for all', pct: 30, vol: 100, delta: 1.2 },
    { name: 'No, regulation and quality issues', pct: 40, vol: 135, delta: -0.4 },
    { name: 'Only in developing countries', pct: 30, vol: 100, delta: 0.3 },
  ]},
  { topic: 'Should governments provide free public WiFi everywhere?', category: 'Infrastructure', region: 'Global', options: [
    { name: 'Yes, internet is a utility', pct: 62, vol: 170, delta: 0.6 },
    { name: 'No, private sector does it better', pct: 22, vol: 60, delta: -0.3 },
    { name: 'In public spaces only', pct: 16, vol: 44, delta: 0.1 },
  ]},
  { topic: 'Is the Great Firewall of China sustainable?', category: 'Tech', region: 'Asia', options: [
    { name: 'Yes, tech enables it', pct: 55, vol: 120, delta: 0.4 },
    { name: 'No, VPNs and innovation bypass it', pct: 28, vol: 60, delta: -0.2 },
    { name: 'Sustainable but economically costly', pct: 17, vol: 38, delta: 0.1 },
  ]},
  { topic: 'Will there be a manned mission to the Moon again before 2028?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, Artemis is on track', pct: 40, vol: 170, delta: 1.0 },
    { name: 'No, delays are inevitable', pct: 42, vol: 180, delta: -0.5 },
    { name: 'China might beat NASA', pct: 18, vol: 78, delta: 0.3 },
  ]},
  { topic: 'Should the minimum wage be $25/hour in the US?', category: 'Economics', region: 'US', options: [
    { name: 'Yes, cost of living demands it', pct: 45, vol: 200, delta: 0.9 },
    { name: 'No, small businesses cannot afford it', pct: 35, vol: 155, delta: -0.4 },
    { name: 'Regional minimum wage instead', pct: 20, vol: 90, delta: 0.2 },
  ]},
  { topic: 'Will Lebanon ever prosecute corrupt politicians?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'No, they protect each other', pct: 62, vol: 230, delta: 0.5 },
    { name: 'Yes, international pressure building', pct: 22, vol: 80, delta: 0.8 },
    { name: 'Only token prosecutions', pct: 16, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Is the TikTok ban in the US justified?', category: 'Tech', region: 'US', options: [
    { name: 'Yes, data security concern', pct: 40, vol: 260, delta: 0.7 },
    { name: 'No, free speech and overreaction', pct: 42, vol: 275, delta: -0.4 },
    { name: 'Force a sale, don\'t ban', pct: 18, vol: 120, delta: 0.2 },
  ]},
  { topic: 'Will hydrogen power replace batteries for vehicles?', category: 'Climate', region: 'Global', options: [
    { name: 'No, batteries are winning', pct: 50, vol: 140, delta: 0.5 },
    { name: 'Yes, for trucks and ships', pct: 30, vol: 85, delta: -0.2 },
    { name: 'Complementary, not replacement', pct: 20, vol: 55, delta: 0.1 },
  ]},
  { topic: 'Should gambling be legalized everywhere?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, regulate and tax it', pct: 48, vol: 130, delta: 0.7 },
    { name: 'No, addiction costs too high', pct: 35, vol: 95, delta: -0.3 },
    { name: 'Only online gambling', pct: 17, vol: 45, delta: 0.1 },
  ]},
  { topic: 'Is the English language becoming too dominant globally?', category: 'Culture', region: 'Global', options: [
    { name: 'Yes, cultural diversity is at risk', pct: 40, vol: 100, delta: 0.6 },
    { name: 'No, it enables communication', pct: 42, vol: 105, delta: -0.3 },
    { name: 'AI translation will balance it', pct: 18, vol: 45, delta: 0.2 },
  ]},
  { topic: 'Should there be term limits for all elected officials?', category: 'Governance', region: 'Global', options: [
    { name: 'Yes, prevents power consolidation', pct: 68, vol: 220, delta: 0.7 },
    { name: 'No, experienced leaders are needed', pct: 20, vol: 65, delta: -0.3 },
    { name: 'Only for executive positions', pct: 12, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will the next pandemic come from a lab or nature?', category: 'Society', region: 'Global', options: [
    { name: 'Lab leak more likely now', pct: 35, vol: 160, delta: 1.0 },
    { name: 'Nature, as always', pct: 40, vol: 180, delta: -0.4 },
    { name: 'Bioweapon is the real risk', pct: 25, vol: 115, delta: 0.3 },
  ]},
  { topic: 'Is the rent crisis solvable without government intervention?', category: 'Economics', region: 'Global', options: [
    { name: 'No, markets have failed', pct: 52, vol: 190, delta: 0.8 },
    { name: 'Yes, build more housing', pct: 30, vol: 110, delta: -0.3 },
    { name: 'Combination approach needed', pct: 18, vol: 65, delta: 0.1 },
  ]},
  { topic: 'Should there be a universal digital identity?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, convenience and inclusion', pct: 35, vol: 100, delta: 0.8 },
    { name: 'No, surveillance dystopia', pct: 42, vol: 120, delta: -0.4 },
    { name: 'Optional and decentralized only', pct: 23, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Will the Suez Canal ever be made redundant?', category: 'Infrastructure', region: 'Middle East', options: [
    { name: 'No, geography is forever', pct: 55, vol: 100, delta: -0.1 },
    { name: 'Arctic routes may compete', pct: 28, vol: 50, delta: 0.7 },
    { name: 'Partially, but never fully', pct: 17, vol: 30, delta: 0.1 },
  ]},
  { topic: 'Is the Arab Spring over or just paused?', category: 'Politics', region: 'Middle East', options: [
    { name: 'Paused, youth frustration remains', pct: 45, vol: 130, delta: 0.8 },
    { name: 'Over, authoritarianism won', pct: 38, vol: 110, delta: -0.4 },
    { name: 'Evolved into different movements', pct: 17, vol: 50, delta: 0.2 },
  ]},
  { topic: 'Should companies be forced to disclose AI use in hiring?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, transparency and fairness', pct: 70, vol: 190, delta: 0.6 },
    { name: 'No, trade secrets', pct: 15, vol: 40, delta: -0.2 },
    { name: 'Only for final decisions', pct: 15, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will water wars define the 21st century?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, scarcity is escalating', pct: 48, vol: 140, delta: 0.9 },
    { name: 'No, desalination will solve it', pct: 25, vol: 75, delta: -0.3 },
    { name: 'Cooperation over conflict', pct: 27, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Should billionaires be allowed to own media companies?', category: 'Society', region: 'Global', options: [
    { name: 'No, corrupts the press', pct: 52, vol: 150, delta: 0.7 },
    { name: 'Yes, private property rights', pct: 28, vol: 80, delta: -0.3 },
    { name: 'With editorial independence rules', pct: 20, vol: 58, delta: 0.1 },
  ]},
  { topic: 'Is the European Union too bureaucratic to survive?', category: 'Politics', region: 'Europe', options: [
    { name: 'Yes, reform or break apart', pct: 35, vol: 120, delta: 0.8 },
    { name: 'No, bureaucracy is the price of unity', pct: 42, vol: 145, delta: -0.3 },
    { name: 'Two-speed Europe is the answer', pct: 23, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Will there be a major cyberattack on global infrastructure?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, it is not if but when', pct: 62, vol: 200, delta: 0.8 },
    { name: 'No, defenses are improving', pct: 20, vol: 65, delta: -0.3 },
    { name: 'Already happening quietly', pct: 18, vol: 58, delta: 0.2 },
  ]},
  { topic: 'Should there be reparations for colonialism?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, historical debt must be paid', pct: 38, vol: 130, delta: 0.9 },
    { name: 'No, present generations are not responsible', pct: 40, vol: 140, delta: -0.4 },
    { name: 'Development aid instead', pct: 22, vol: 75, delta: 0.2 },
  ]},
  { topic: 'Is de-dollarization actually happening?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, slowly but surely', pct: 38, vol: 160, delta: 1.2 },
    { name: 'No, dollar is still king', pct: 42, vol: 175, delta: -0.5 },
    { name: 'Diversification, not replacement', pct: 20, vol: 85, delta: 0.2 },
  ]},
  { topic: 'Will lab-grown diamonds destroy the natural diamond market?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, same quality, fraction of cost', pct: 48, vol: 110, delta: 1.0 },
    { name: 'No, luxury branding preserves naturals', pct: 35, vol: 80, delta: -0.4 },
    { name: 'Two separate markets', pct: 17, vol: 40, delta: 0.2 },
  ]},
  { topic: 'Should there be a global ban on single-use plastics?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, oceans are dying', pct: 62, vol: 210, delta: 0.7 },
    { name: 'No, no viable alternatives yet', pct: 20, vol: 68, delta: -0.3 },
    { name: 'Phase out over 10 years', pct: 18, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Will AI-generated music replace human artists?', category: 'Culture', region: 'Global', options: [
    { name: 'No, art needs human soul', pct: 50, vol: 170, delta: -0.3 },
    { name: 'Yes, for commercial music', pct: 28, vol: 95, delta: 1.0 },
    { name: 'Collaboration is the future', pct: 22, vol: 75, delta: 0.2 },
  ]},
  { topic: 'Is Lebanon\'s confessional system the root of all problems?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'Yes, it breeds corruption and division', pct: 60, vol: 200, delta: 0.8 },
    { name: 'No, it protects minorities', pct: 22, vol: 75, delta: -0.4 },
    { name: 'The people, not the system', pct: 18, vol: 60, delta: 0.2 },
  ]},
]

async function main() {
  console.log(`Seeding batch 3: ${POLLS.length} polls...`)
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
