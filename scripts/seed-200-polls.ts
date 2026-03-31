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
  return topic
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, 80)
}

const POLLS: PollDef[] = [
  // ──── GEOPOLITICS (30) ────
  { topic: 'Will China invade Taiwan before 2030?', category: 'Geopolitics', region: 'Asia', options: [
    { name: 'Yes, military action is likely', pct: 18, vol: 142, delta: 1.2 },
    { name: 'No, deterrence will hold', pct: 62, vol: 310, delta: -0.5 },
    { name: 'Only a naval blockade', pct: 20, vol: 88, delta: 0.3 },
  ]},
  { topic: 'Is NATO expansion destabilizing Europe?', category: 'Geopolitics', region: 'Europe', options: [
    { name: 'Yes, it provokes Russia', pct: 35, vol: 180, delta: 0.8 },
    { name: 'No, it strengthens security', pct: 55, vol: 260, delta: -0.3 },
    { name: 'Mixed effects', pct: 10, vol: 45, delta: 0.1 },
  ]},
  { topic: 'Will the Russia-Ukraine war end in 2026?', category: 'Geopolitics', region: 'Europe', options: [
    { name: 'Yes, ceasefire by year end', pct: 22, vol: 310, delta: 2.1 },
    { name: 'No, fighting continues', pct: 58, vol: 420, delta: -1.1 },
    { name: 'Frozen conflict', pct: 20, vol: 150, delta: 0.4 },
  ]},
  { topic: 'Should the US withdraw troops from the Middle East?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, end forever wars', pct: 45, vol: 200, delta: 0.9 },
    { name: 'No, regional stability depends on it', pct: 40, vol: 190, delta: -0.6 },
    { name: 'Reduce but maintain presence', pct: 15, vol: 70, delta: 0.2 },
  ]},
  { topic: 'Is the Abraham Accords peace framework still viable?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, normalization continues', pct: 38, vol: 120, delta: -1.2 },
    { name: 'No, Gaza conflict ended it', pct: 42, vol: 150, delta: 1.5 },
    { name: 'Only with Saudi involvement', pct: 20, vol: 80, delta: 0.3 },
  ]},
  { topic: 'Will Iran develop a nuclear weapon in the next 5 years?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, enrichment is too advanced', pct: 40, vol: 220, delta: 1.8 },
    { name: 'No, diplomacy will prevent it', pct: 25, vol: 110, delta: -0.7 },
    { name: 'They already have capability', pct: 35, vol: 180, delta: 0.5 },
  ]},
  { topic: 'Is the two-state solution for Israel-Palestine dead?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, settlements made it impossible', pct: 55, vol: 340, delta: 0.8 },
    { name: 'No, it remains the only path', pct: 30, vol: 180, delta: -0.4 },
    { name: 'A new framework is needed', pct: 15, vol: 90, delta: 0.2 },
  ]},
  { topic: 'Will Turkey leave NATO?', category: 'Geopolitics', region: 'Europe', options: [
    { name: 'No, too strategically important', pct: 72, vol: 190, delta: -0.2 },
    { name: 'Yes, Erdogan is drifting away', pct: 15, vol: 55, delta: 0.8 },
    { name: 'Suspended membership possible', pct: 13, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Is BRICS a real challenge to Western hegemony?', category: 'Geopolitics', region: 'Global', options: [
    { name: 'Yes, a new world order is forming', pct: 38, vol: 160, delta: 1.3 },
    { name: 'No, too internally divided', pct: 45, vol: 200, delta: -0.5 },
    { name: 'Only economically, not militarily', pct: 17, vol: 70, delta: 0.2 },
  ]},
  { topic: 'Will North Korea ever denuclearize?', category: 'Geopolitics', region: 'Asia', options: [
    { name: 'No, nuclear weapons are their survival', pct: 78, vol: 180, delta: -0.1 },
    { name: 'Only with regime change', pct: 15, vol: 40, delta: 0.3 },
    { name: 'Possible with major incentives', pct: 7, vol: 20, delta: 0.1 },
  ]},
  { topic: 'Should Germany rearm to Cold War levels?', category: 'Geopolitics', region: 'Europe', options: [
    { name: 'Yes, Europe must defend itself', pct: 52, vol: 140, delta: 1.5 },
    { name: 'No, diplomacy over militarism', pct: 33, vol: 90, delta: -0.8 },
    { name: 'Moderate increase only', pct: 15, vol: 40, delta: 0.2 },
  ]},
  { topic: 'Is the South China Sea heading toward military conflict?', category: 'Geopolitics', region: 'Asia', options: [
    { name: 'Yes, tensions are escalating', pct: 35, vol: 110, delta: 1.1 },
    { name: 'No, economic ties prevent it', pct: 50, vol: 160, delta: -0.3 },
    { name: 'Proxy conflicts more likely', pct: 15, vol: 45, delta: 0.2 },
  ]},
  { topic: 'Will Egypt face a political uprising again?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, economic pressure is mounting', pct: 30, vol: 95, delta: 1.2 },
    { name: 'No, military grip is too strong', pct: 55, vol: 170, delta: -0.4 },
    { name: 'Not uprising but gradual reform', pct: 15, vol: 45, delta: 0.1 },
  ]},
  { topic: 'Is the Arctic becoming the next geopolitical battleground?', category: 'Geopolitics', region: 'Global', options: [
    { name: 'Yes, resources are too valuable', pct: 60, vol: 120, delta: 0.7 },
    { name: 'No, cooperation will prevail', pct: 25, vol: 50, delta: -0.3 },
    { name: 'Already is', pct: 15, vol: 30, delta: 0.2 },
  ]},
  { topic: 'Should the UN Security Council be reformed?', category: 'Geopolitics', region: 'Global', options: [
    { name: 'Yes, veto power is outdated', pct: 72, vol: 280, delta: 0.5 },
    { name: 'No, stability requires current structure', pct: 18, vol: 70, delta: -0.3 },
    { name: 'Add members but keep veto', pct: 10, vol: 40, delta: 0.1 },
  ]},

  // ──── POLITICS (25) ────
  { topic: 'Will Trump run again in 2028?', category: 'Politics', region: 'US', options: [
    { name: 'No, term limits prevent it', pct: 85, vol: 500, delta: 0.2 },
    { name: 'He will try to change the rules', pct: 15, vol: 90, delta: -0.1 },
  ]},
  { topic: 'Who will win the 2028 US Presidential Election?', category: 'Politics', region: 'US', options: [
    { name: 'Republican candidate', pct: 45, vol: 380, delta: 1.5 },
    { name: 'Democratic candidate', pct: 42, vol: 360, delta: -0.8 },
    { name: 'Third party breakthrough', pct: 13, vol: 110, delta: 0.3 },
  ]},
  { topic: 'Is democracy in decline globally?', category: 'Politics', region: 'Global', options: [
    { name: 'Yes, authoritarianism is rising', pct: 62, vol: 290, delta: 0.9 },
    { name: 'No, setbacks are temporary', pct: 25, vol: 120, delta: -0.4 },
    { name: 'Only in certain regions', pct: 13, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Should voting be mandatory in democracies?', category: 'Politics', region: 'Global', options: [
    { name: 'Yes, it strengthens democracy', pct: 48, vol: 110, delta: 0.5 },
    { name: 'No, freedom includes abstaining', pct: 42, vol: 95, delta: -0.3 },
    { name: 'Only for national elections', pct: 10, vol: 25, delta: 0.1 },
  ]},
  { topic: 'Will the UK rejoin the EU?', category: 'Politics', region: 'Europe', options: [
    { name: 'Not in the next decade', pct: 55, vol: 180, delta: -0.2 },
    { name: 'Yes, public opinion is shifting', pct: 30, vol: 100, delta: 1.1 },
    { name: 'Closer alignment without membership', pct: 15, vol: 50, delta: 0.3 },
  ]},
  { topic: 'Is populism destroying traditional political parties?', category: 'Politics', region: 'Global', options: [
    { name: 'Yes, the center is collapsing', pct: 55, vol: 160, delta: 0.8 },
    { name: 'No, parties adapt', pct: 30, vol: 85, delta: -0.5 },
    { name: 'It depends on the country', pct: 15, vol: 45, delta: 0.2 },
  ]},
  { topic: 'Should there be age limits for political leaders?', category: 'Politics', region: 'Global', options: [
    { name: 'Yes, max age of 70', pct: 65, vol: 320, delta: 1.2 },
    { name: 'No, voters should decide', pct: 25, vol: 120, delta: -0.6 },
    { name: 'Cognitive tests instead', pct: 10, vol: 50, delta: 0.2 },
  ]},
  { topic: 'Will France shift further right in its next election?', category: 'Politics', region: 'Europe', options: [
    { name: 'Yes, Le Pen\'s movement is growing', pct: 48, vol: 130, delta: 1.3 },
    { name: 'No, centrists will hold', pct: 35, vol: 95, delta: -0.7 },
    { name: 'A left-wing surprise', pct: 17, vol: 45, delta: 0.2 },
  ]},
  { topic: 'Should social media companies be regulated like utilities?', category: 'Politics', region: 'Global', options: [
    { name: 'Yes, they have too much power', pct: 58, vol: 210, delta: 0.9 },
    { name: 'No, free market should decide', pct: 28, vol: 100, delta: -0.5 },
    { name: 'Light regulation only', pct: 14, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Is India becoming the next superpower?', category: 'Politics', region: 'Asia', options: [
    { name: 'Yes, demographics and growth support it', pct: 45, vol: 200, delta: 1.1 },
    { name: 'No, internal challenges are too great', pct: 35, vol: 155, delta: -0.4 },
    { name: 'Regional power, not superpower', pct: 20, vol: 90, delta: 0.2 },
  ]},
  { topic: 'Should former presidents have immunity from prosecution?', category: 'Politics', region: 'US', options: [
    { name: 'No, no one is above the law', pct: 68, vol: 280, delta: 0.6 },
    { name: 'Yes, for official acts only', pct: 22, vol: 90, delta: -0.3 },
    { name: 'It depends on the charges', pct: 10, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will Scotland ever gain independence?', category: 'Politics', region: 'Europe', options: [
    { name: 'Yes, eventually', pct: 35, vol: 90, delta: 0.7 },
    { name: 'No, the union will hold', pct: 50, vol: 130, delta: -0.3 },
    { name: 'Only if UK economy collapses', pct: 15, vol: 40, delta: 0.2 },
  ]},

  // ──── ECONOMICS (25) ────
  { topic: 'Will the US dollar lose its reserve currency status?', category: 'Economics', region: 'Global', options: [
    { name: 'Not in our lifetime', pct: 50, vol: 280, delta: -0.3 },
    { name: 'Yes, BRICS currencies are rising', pct: 25, vol: 140, delta: 1.2 },
    { name: 'Gradual decline, not collapse', pct: 25, vol: 140, delta: 0.4 },
  ]},
  { topic: 'Is a global recession coming in 2026-2027?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, signs are everywhere', pct: 40, vol: 320, delta: 1.8 },
    { name: 'No, soft landing achieved', pct: 35, vol: 280, delta: -0.9 },
    { name: 'Only in certain regions', pct: 25, vol: 200, delta: 0.3 },
  ]},
  { topic: 'Should central banks adopt digital currencies?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, modernize the system', pct: 42, vol: 160, delta: 0.8 },
    { name: 'No, privacy concerns', pct: 38, vol: 145, delta: -0.4 },
    { name: 'Only alongside cash', pct: 20, vol: 75, delta: 0.1 },
  ]},
  { topic: 'Will Bitcoin reach $200,000?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, within 2 years', pct: 30, vol: 380, delta: 2.5 },
    { name: 'No, regulation will cap it', pct: 35, vol: 420, delta: -1.1 },
    { name: 'Eventually, but not soon', pct: 35, vol: 400, delta: 0.8 },
  ]},
  { topic: 'Is universal basic income inevitable?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, automation demands it', pct: 45, vol: 190, delta: 1.1 },
    { name: 'No, too expensive', pct: 35, vol: 150, delta: -0.5 },
    { name: 'Targeted programs instead', pct: 20, vol: 85, delta: 0.2 },
  ]},
  { topic: 'Will the Federal Reserve cut rates in 2026?', category: 'Economics', region: 'US', options: [
    { name: 'Yes, at least twice', pct: 38, vol: 250, delta: 1.5 },
    { name: 'No, inflation is still sticky', pct: 40, vol: 260, delta: -0.7 },
    { name: 'One cut maximum', pct: 22, vol: 140, delta: 0.3 },
  ]},
  { topic: 'Is the Chinese economy heading for a Japan-style lost decade?', category: 'Economics', region: 'Asia', options: [
    { name: 'Yes, property crisis mirrors Japan', pct: 42, vol: 180, delta: 1.2 },
    { name: 'No, government can intervene', pct: 33, vol: 140, delta: -0.6 },
    { name: 'Slower growth but not stagnation', pct: 25, vol: 110, delta: 0.2 },
  ]},
  { topic: 'Should billionaires be taxed at 70%+?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, inequality is unsustainable', pct: 55, vol: 310, delta: 0.8 },
    { name: 'No, it kills investment', pct: 30, vol: 170, delta: -0.4 },
    { name: 'Close loopholes first', pct: 15, vol: 85, delta: 0.2 },
  ]},
  { topic: 'Will the housing bubble burst?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, prices are unsustainable', pct: 45, vol: 260, delta: 1.4 },
    { name: 'No, supply shortage keeps prices up', pct: 40, vol: 230, delta: -0.6 },
    { name: 'Correction, not crash', pct: 15, vol: 85, delta: 0.2 },
  ]},
  { topic: 'Is the gig economy exploiting workers?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, no benefits or stability', pct: 52, vol: 140, delta: 0.7 },
    { name: 'No, flexibility is valued', pct: 33, vol: 90, delta: -0.4 },
    { name: 'Needs better regulation', pct: 15, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will oil prices crash as renewables scale?', category: 'Economics', region: 'Global', options: [
    { name: 'Yes, within a decade', pct: 28, vol: 130, delta: 0.9 },
    { name: 'No, demand stays strong', pct: 45, vol: 210, delta: -0.5 },
    { name: 'Gradual decline', pct: 27, vol: 125, delta: 0.2 },
  ]},
  { topic: 'Should student loan debt be forgiven?', category: 'Economics', region: 'US', options: [
    { name: 'Yes, fully', pct: 35, vol: 240, delta: 0.6 },
    { name: 'No, personal responsibility', pct: 40, vol: 275, delta: -0.3 },
    { name: 'Partial forgiveness only', pct: 25, vol: 170, delta: 0.2 },
  ]},

  // ──── TECH (25) ────
  { topic: 'Will AGI (Artificial General Intelligence) arrive by 2030?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, progress is exponential', pct: 35, vol: 310, delta: 2.1 },
    { name: 'No, we are decades away', pct: 40, vol: 350, delta: -0.8 },
    { name: 'Narrow superintelligence first', pct: 25, vol: 220, delta: 0.5 },
  ]},
  { topic: 'Should AI-generated content be labeled by law?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, transparency is essential', pct: 72, vol: 280, delta: 0.6 },
    { name: 'No, too hard to enforce', pct: 18, vol: 70, delta: -0.3 },
    { name: 'Only for political content', pct: 10, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will quantum computers break current encryption?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, within 10 years', pct: 45, vol: 160, delta: 1.3 },
    { name: 'No, post-quantum crypto will adapt', pct: 40, vol: 140, delta: -0.5 },
    { name: 'Only nation-states will have access', pct: 15, vol: 55, delta: 0.2 },
  ]},
  { topic: 'Is Elon Musk good or bad for tech innovation?', category: 'Tech', region: 'Global', options: [
    { name: 'Good, he pushes boundaries', pct: 40, vol: 310, delta: -1.2 },
    { name: 'Bad, erratic leadership', pct: 42, vol: 330, delta: 1.5 },
    { name: 'Mixed, depends on the company', pct: 18, vol: 140, delta: 0.3 },
  ]},
  { topic: 'Will self-driving cars be mainstream by 2030?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, Tesla and Waymo are close', pct: 35, vol: 180, delta: 1.0 },
    { name: 'No, regulation and trust issues', pct: 40, vol: 205, delta: -0.5 },
    { name: 'Only in limited areas', pct: 25, vol: 130, delta: 0.2 },
  ]},
  { topic: 'Should Big Tech be broken up?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, monopoly power is dangerous', pct: 55, vol: 220, delta: 0.8 },
    { name: 'No, they drive innovation', pct: 30, vol: 120, delta: -0.4 },
    { name: 'Regulate, don\'t break up', pct: 15, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Will Apple release AR glasses that replace the iPhone?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, within 5 years', pct: 30, vol: 150, delta: 1.2 },
    { name: 'No, phones are here to stay', pct: 45, vol: 225, delta: -0.5 },
    { name: 'Complement, not replace', pct: 25, vol: 125, delta: 0.2 },
  ]},
  { topic: 'Is social media addiction a public health emergency?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, especially for youth', pct: 68, vol: 290, delta: 0.9 },
    { name: 'No, personal responsibility', pct: 20, vol: 85, delta: -0.4 },
    { name: 'Only for minors', pct: 12, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Will OpenAI remain the AI leader or will Google overtake?', category: 'Tech', region: 'Global', options: [
    { name: 'OpenAI stays ahead', pct: 35, vol: 200, delta: -1.0 },
    { name: 'Google/DeepMind overtakes', pct: 40, vol: 230, delta: 1.3 },
    { name: 'Open source wins', pct: 25, vol: 140, delta: 0.5 },
  ]},
  { topic: 'Should children under 16 be banned from social media?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, protect their development', pct: 60, vol: 250, delta: 1.1 },
    { name: 'No, education is better', pct: 25, vol: 105, delta: -0.5 },
    { name: 'Parental controls instead', pct: 15, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Will SpaceX send humans to Mars by 2030?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, Musk will deliver', pct: 20, vol: 160, delta: -0.8 },
    { name: 'No, too many technical challenges', pct: 55, vol: 440, delta: 0.9 },
    { name: 'By 2035 maybe', pct: 25, vol: 200, delta: 0.3 },
  ]},
  { topic: 'Is the metaverse dead?', category: 'Tech', region: 'Global', options: [
    { name: 'Yes, it was overhyped', pct: 60, vol: 180, delta: 0.5 },
    { name: 'No, it is evolving quietly', pct: 25, vol: 75, delta: -0.3 },
    { name: 'Rebranded as spatial computing', pct: 15, vol: 45, delta: 0.2 },
  ]},

  // ──── CLIMATE (15) ────
  { topic: 'Will global temperatures exceed 1.5°C above pre-industrial levels by 2030?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, we already passed it temporarily', pct: 65, vol: 220, delta: 0.8 },
    { name: 'No, efforts are working', pct: 15, vol: 50, delta: -0.4 },
    { name: 'Temporarily but not permanently', pct: 20, vol: 70, delta: 0.2 },
  ]},
  { topic: 'Should nuclear energy be part of the climate solution?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, cleanest baseload energy', pct: 58, vol: 240, delta: 1.2 },
    { name: 'No, too dangerous and expensive', pct: 28, vol: 115, delta: -0.5 },
    { name: 'Only with new reactor designs', pct: 14, vol: 60, delta: 0.2 },
  ]},
  { topic: 'Will electric vehicles outsell gas cars by 2030?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, the tipping point is near', pct: 40, vol: 190, delta: 1.5 },
    { name: 'No, infrastructure not ready', pct: 38, vol: 180, delta: -0.7 },
    { name: 'Only in Europe and China', pct: 22, vol: 105, delta: 0.3 },
  ]},
  { topic: 'Is carbon capture technology a real solution or a distraction?', category: 'Climate', region: 'Global', options: [
    { name: 'Distraction from reducing emissions', pct: 45, vol: 130, delta: 0.6 },
    { name: 'Real solution alongside renewables', pct: 40, vol: 115, delta: -0.3 },
    { name: 'Too early to tell', pct: 15, vol: 45, delta: 0.1 },
  ]},
  { topic: 'Should airlines be forced to offset all carbon emissions?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, aviation is a major polluter', pct: 55, vol: 140, delta: 0.7 },
    { name: 'No, it will make flying unaffordable', pct: 30, vol: 75, delta: -0.4 },
    { name: 'Gradual phase-in over 10 years', pct: 15, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Will the Amazon rainforest reach a tipping point?', category: 'Climate', region: 'South America', options: [
    { name: 'Yes, deforestation is accelerating', pct: 50, vol: 160, delta: 0.9 },
    { name: 'No, conservation efforts are working', pct: 25, vol: 80, delta: -0.5 },
    { name: 'Already past the point of no return', pct: 25, vol: 80, delta: 0.3 },
  ]},
  { topic: 'Should meat consumption be taxed to fight climate change?', category: 'Climate', region: 'Global', options: [
    { name: 'Yes, livestock is a major emitter', pct: 35, vol: 110, delta: 0.8 },
    { name: 'No, personal choice', pct: 50, vol: 155, delta: -0.4 },
    { name: 'Only industrial farming', pct: 15, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Is desalination the answer to water scarcity?', category: 'Climate', region: 'Middle East', options: [
    { name: 'Yes, technology is improving', pct: 45, vol: 120, delta: 0.9 },
    { name: 'No, too energy-intensive', pct: 30, vol: 80, delta: -0.3 },
    { name: 'Part of the solution, not all', pct: 25, vol: 65, delta: 0.1 },
  ]},

  // ──── CULTURE & SOCIETY (25) ────
  { topic: 'Is the era of movie theaters over?', category: 'Culture', region: 'Global', options: [
    { name: 'Yes, streaming killed them', pct: 35, vol: 140, delta: 0.8 },
    { name: 'No, the experience is irreplaceable', pct: 45, vol: 180, delta: -0.4 },
    { name: 'They will survive as premium venues', pct: 20, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Should college education be free for all?', category: 'Culture', region: 'Global', options: [
    { name: 'Yes, it is a basic right', pct: 55, vol: 220, delta: 0.9 },
    { name: 'No, quality would decline', pct: 28, vol: 110, delta: -0.4 },
    { name: 'Subsidized, not free', pct: 17, vol: 70, delta: 0.1 },
  ]},
  { topic: 'Is cancel culture helping or hurting society?', category: 'Culture', region: 'Global', options: [
    { name: 'Hurting, it suppresses free speech', pct: 48, vol: 190, delta: 0.7 },
    { name: 'Helping, accountability matters', pct: 32, vol: 130, delta: -0.3 },
    { name: 'Both, it depends', pct: 20, vol: 80, delta: 0.1 },
  ]},
  { topic: 'Will AI make traditional education obsolete?', category: 'Culture', region: 'Global', options: [
    { name: 'Yes, personalized AI tutors will dominate', pct: 30, vol: 150, delta: 1.4 },
    { name: 'No, human teachers are irreplaceable', pct: 45, vol: 225, delta: -0.6 },
    { name: 'Hybrid model will emerge', pct: 25, vol: 125, delta: 0.3 },
  ]},
  { topic: 'Is the birth rate crisis a real threat to civilization?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, economic collapse is coming', pct: 40, vol: 160, delta: 1.0 },
    { name: 'No, technology compensates', pct: 30, vol: 120, delta: -0.4 },
    { name: 'Only in certain countries', pct: 30, vol: 120, delta: 0.2 },
  ]},
  { topic: 'Should governments regulate fast fashion?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, environmental damage is massive', pct: 58, vol: 140, delta: 0.7 },
    { name: 'No, consumer choice', pct: 25, vol: 60, delta: -0.3 },
    { name: 'Tax it but don\'t ban it', pct: 17, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Is loneliness the biggest public health crisis of our time?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, it is an epidemic', pct: 60, vol: 180, delta: 0.8 },
    { name: 'No, other crises are bigger', pct: 25, vol: 75, delta: -0.3 },
    { name: 'One of many, not the biggest', pct: 15, vol: 45, delta: 0.1 },
  ]},
  { topic: 'Should recreational drugs be decriminalized?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, prohibition has failed', pct: 48, vol: 170, delta: 0.9 },
    { name: 'No, it sends the wrong message', pct: 35, vol: 125, delta: -0.5 },
    { name: 'Only cannabis', pct: 17, vol: 60, delta: 0.2 },
  ]},
  { topic: 'Will lab-grown meat replace traditional farming?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, within 20 years', pct: 25, vol: 100, delta: 1.1 },
    { name: 'No, cultural resistance too strong', pct: 45, vol: 180, delta: -0.4 },
    { name: 'Niche market only', pct: 30, vol: 120, delta: 0.2 },
  ]},
  { topic: 'Is the four-day work week the future?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, productivity stays the same', pct: 55, vol: 240, delta: 1.3 },
    { name: 'No, most industries can\'t afford it', pct: 30, vol: 130, delta: -0.5 },
    { name: 'Only for office workers', pct: 15, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Should there be a global minimum tax on corporations?', category: 'Society', region: 'Global', options: [
    { name: 'Yes, stop the race to the bottom', pct: 62, vol: 180, delta: 0.7 },
    { name: 'No, sovereign nations decide', pct: 25, vol: 75, delta: -0.3 },
    { name: 'Already agreed, needs enforcement', pct: 13, vol: 40, delta: 0.1 },
  ]},

  // ──── LEBANON SPECIFIC (30) ────
  { topic: 'Will Lebanon hold parliamentary elections on time?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'Yes, international pressure ensures it', pct: 40, vol: 180, delta: 1.2 },
    { name: 'No, delays as usual', pct: 45, vol: 200, delta: -0.5 },
    { name: 'Delayed but within 6 months', pct: 15, vol: 65, delta: 0.1 },
  ]},
  { topic: 'Can Lebanon attract foreign investment again?', category: 'Economy', region: 'Lebanon', options: [
    { name: 'Yes, with reforms and stability', pct: 30, vol: 95, delta: 0.9 },
    { name: 'No, trust is completely broken', pct: 50, vol: 160, delta: -0.4 },
    { name: 'Only in specific sectors like tech', pct: 20, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Should Lebanon legalize cannabis for economic recovery?', category: 'Economy', region: 'Lebanon', options: [
    { name: 'Yes, huge agricultural potential', pct: 55, vol: 140, delta: 1.5 },
    { name: 'No, social consequences', pct: 28, vol: 70, delta: -0.6 },
    { name: 'Medical only', pct: 17, vol: 45, delta: 0.2 },
  ]},
  { topic: 'Is the Lebanese army capable of defending the country?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'No, severely underfunded', pct: 60, vol: 130, delta: 0.7 },
    { name: 'Yes, with international support', pct: 25, vol: 55, delta: -0.3 },
    { name: 'Only for internal security', pct: 15, vol: 35, delta: 0.1 },
  ]},
  { topic: 'Will the Beirut explosion investigation ever reach a verdict?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'No, political obstruction too strong', pct: 65, vol: 250, delta: 0.5 },
    { name: 'Yes, international court may step in', pct: 20, vol: 75, delta: 0.8 },
    { name: 'Partial truth but no accountability', pct: 15, vol: 60, delta: 0.1 },
  ]},
  { topic: 'Should Lebanon adopt a secular civil state?', category: 'Society', region: 'Lebanon', options: [
    { name: 'Yes, confessionalism has failed', pct: 62, vol: 220, delta: 1.3 },
    { name: 'No, it protects communities', pct: 22, vol: 78, delta: -0.6 },
    { name: 'Gradual transition needed', pct: 16, vol: 55, delta: 0.2 },
  ]},
  { topic: 'Can the Lebanese pound ever recover?', category: 'Economy', region: 'Lebanon', options: [
    { name: 'No, the collapse is permanent', pct: 55, vol: 190, delta: 0.4 },
    { name: 'Yes, with IMF deal and reforms', pct: 25, vol: 85, delta: 0.8 },
    { name: 'Stabilize at current rate', pct: 20, vol: 70, delta: -0.2 },
  ]},
  { topic: 'Is Lebanese emigration an irreversible brain drain?', category: 'Society', region: 'Lebanon', options: [
    { name: 'Yes, the best talent has left', pct: 58, vol: 170, delta: 0.9 },
    { name: 'No, diaspora returns when stability comes', pct: 27, vol: 80, delta: -0.4 },
    { name: 'Remote work bridges the gap', pct: 15, vol: 45, delta: 0.2 },
  ]},
  { topic: 'Should UNIFIL have a stronger mandate in South Lebanon?', category: 'Geopolitics', region: 'Lebanon', options: [
    { name: 'Yes, current mandate is toothless', pct: 45, vol: 120, delta: 1.1 },
    { name: 'No, sovereignty concerns', pct: 35, vol: 95, delta: -0.5 },
    { name: 'Only with Lebanese army cooperation', pct: 20, vol: 55, delta: 0.2 },
  ]},
  { topic: 'Will renewable energy solve Lebanon\'s electricity crisis?', category: 'Infrastructure', region: 'Lebanon', options: [
    { name: 'Yes, solar is already booming', pct: 48, vol: 130, delta: 1.4 },
    { name: 'No, grid infrastructure is broken', pct: 35, vol: 95, delta: -0.5 },
    { name: 'Part of the solution', pct: 17, vol: 45, delta: 0.2 },
  ]},
  { topic: 'Should Lebanon merge its redundant government agencies?', category: 'Governance', region: 'Lebanon', options: [
    { name: 'Yes, massive waste reduction', pct: 72, vol: 160, delta: 0.6 },
    { name: 'No, employment concerns', pct: 15, vol: 35, delta: -0.3 },
    { name: 'Gradual reform', pct: 13, vol: 30, delta: 0.1 },
  ]},
  { topic: 'Is Lebanese cuisine the best in the Middle East?', category: 'Culture', region: 'Lebanon', options: [
    { name: 'Yes, undisputed', pct: 65, vol: 280, delta: 0.3 },
    { name: 'Turkish cuisine competes', pct: 20, vol: 85, delta: -0.1 },
    { name: 'Levantine cuisine as a whole', pct: 15, vol: 65, delta: 0.1 },
  ]},
  { topic: 'Can Beirut reclaim its status as the Paris of the Middle East?', category: 'Culture', region: 'Lebanon', options: [
    { name: 'Yes, resilience always wins', pct: 35, vol: 150, delta: 0.9 },
    { name: 'No, Dubai took that title', pct: 40, vol: 170, delta: -0.4 },
    { name: 'Different era, different identity', pct: 25, vol: 105, delta: 0.2 },
  ]},
  { topic: 'Should Lebanon build a metro system in Beirut?', category: 'Infrastructure', region: 'Lebanon', options: [
    { name: 'Yes, traffic is unbearable', pct: 70, vol: 190, delta: 0.8 },
    { name: 'No, too expensive for current economy', pct: 20, vol: 55, delta: -0.3 },
    { name: 'Bus rapid transit first', pct: 10, vol: 28, delta: 0.1 },
  ]},
  { topic: 'Will Lebanese startups put the country on the global tech map?', category: 'Tech', region: 'Lebanon', options: [
    { name: 'Yes, talent is world-class', pct: 45, vol: 120, delta: 1.2 },
    { name: 'No, brain drain is too severe', pct: 35, vol: 95, delta: -0.5 },
    { name: 'Diaspora-led, not Beirut-based', pct: 20, vol: 55, delta: 0.2 },
  ]},

  // ──── MIDDLE EAST (20) ────
  { topic: 'Is Dubai\'s economic model sustainable long-term?', category: 'Economics', region: 'Middle East', options: [
    { name: 'Yes, diversification is working', pct: 50, vol: 180, delta: 0.7 },
    { name: 'No, built on unsustainable foundations', pct: 30, vol: 110, delta: -0.3 },
    { name: 'Only with continued immigration', pct: 20, vol: 70, delta: 0.2 },
  ]},
  { topic: 'Will Iraq achieve political stability in the next decade?', category: 'Politics', region: 'Middle East', options: [
    { name: 'Yes, new generation is rising', pct: 25, vol: 80, delta: 0.8 },
    { name: 'No, sectarian divisions persist', pct: 50, vol: 160, delta: -0.3 },
    { name: 'Partial stability in some regions', pct: 25, vol: 80, delta: 0.1 },
  ]},
  { topic: 'Should Qatar host more global sporting events?', category: 'Sports', region: 'Middle East', options: [
    { name: 'Yes, infrastructure is ready', pct: 35, vol: 90, delta: 0.5 },
    { name: 'No, human rights concerns', pct: 45, vol: 115, delta: -0.3 },
    { name: 'Only with labor reforms', pct: 20, vol: 50, delta: 0.1 },
  ]},
  { topic: 'Will Jordan\'s economy survive without foreign aid?', category: 'Economics', region: 'Middle East', options: [
    { name: 'No, structurally dependent', pct: 55, vol: 100, delta: 0.6 },
    { name: 'Yes, reforms can diversify', pct: 25, vol: 45, delta: -0.2 },
    { name: 'Partial independence possible', pct: 20, vol: 35, delta: 0.1 },
  ]},
  { topic: 'Is the Saudi-Iran rivalry cooling down?', category: 'Geopolitics', region: 'Middle East', options: [
    { name: 'Yes, China-brokered deal holds', pct: 40, vol: 140, delta: 1.0 },
    { name: 'No, proxy wars continue', pct: 38, vol: 130, delta: -0.5 },
    { name: 'Surface-level only', pct: 22, vol: 75, delta: 0.2 },
  ]},
  { topic: 'Will the Suez Canal remain relevant with Arctic shipping routes?', category: 'Economics', region: 'Middle East', options: [
    { name: 'Yes, it is irreplaceable', pct: 55, vol: 110, delta: -0.2 },
    { name: 'No, climate change opens alternatives', pct: 25, vol: 50, delta: 0.8 },
    { name: 'Reduced importance but still vital', pct: 20, vol: 40, delta: 0.1 },
  ]},
  { topic: 'Should Middle Eastern countries abolish the kafala system?', category: 'Society', region: 'Middle East', options: [
    { name: 'Yes, it is modern slavery', pct: 70, vol: 190, delta: 0.7 },
    { name: 'Reform it, don\'t abolish', pct: 20, vol: 55, delta: -0.3 },
    { name: 'Already being reformed', pct: 10, vol: 28, delta: 0.1 },
  ]},

  // ──── SPORTS (10) ────
  { topic: 'Who will win the 2026 FIFA World Cup?', category: 'Sports', region: 'Global', options: [
    { name: 'Brazil', pct: 22, vol: 350, delta: 1.5 },
    { name: 'France', pct: 20, vol: 320, delta: -0.3 },
    { name: 'Argentina', pct: 18, vol: 290, delta: 0.8 },
    { name: 'Other', pct: 40, vol: 640, delta: 0.2 },
  ]},
  { topic: 'Is the Premier League the best football league in the world?', category: 'Sports', region: 'Europe', options: [
    { name: 'Yes, most competitive', pct: 55, vol: 250, delta: 0.5 },
    { name: 'No, La Liga has better talent', pct: 25, vol: 115, delta: -0.2 },
    { name: 'Saudi Pro League is rising', pct: 20, vol: 90, delta: 1.3 },
  ]},
  { topic: 'Should esports be in the Olympics?', category: 'Sports', region: 'Global', options: [
    { name: 'Yes, it is the future of competition', pct: 45, vol: 180, delta: 1.0 },
    { name: 'No, it is not a real sport', pct: 35, vol: 140, delta: -0.5 },
    { name: 'Separate gaming Olympics', pct: 20, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Will Saudi Arabia\'s sports investment pay off?', category: 'Sports', region: 'Middle East', options: [
    { name: 'Yes, global attention achieved', pct: 40, vol: 160, delta: 0.8 },
    { name: 'No, sportswashing backlash', pct: 38, vol: 150, delta: -0.4 },
    { name: 'Short-term gain only', pct: 22, vol: 88, delta: 0.2 },
  ]},

  // ──── COMPANIES (10) ────
  { topic: 'Will Nvidia remain the AI chip king?', category: 'Companies', region: 'Global', options: [
    { name: 'Yes, moat is too deep', pct: 50, vol: 280, delta: -0.5 },
    { name: 'AMD and custom chips will compete', pct: 35, vol: 195, delta: 1.2 },
    { name: 'China will build alternatives', pct: 15, vol: 85, delta: 0.3 },
  ]},
  { topic: 'Is Boeing\'s safety crisis fixable?', category: 'Companies', region: 'US', options: [
    { name: 'Yes, new leadership can turn it around', pct: 30, vol: 120, delta: 0.8 },
    { name: 'No, systemic cultural problems', pct: 50, vol: 200, delta: -0.4 },
    { name: 'Takes a decade of reform', pct: 20, vol: 80, delta: 0.2 },
  ]},
  { topic: 'Will Netflix survive the streaming wars?', category: 'Companies', region: 'Global', options: [
    { name: 'Yes, first-mover advantage', pct: 55, vol: 180, delta: 0.5 },
    { name: 'No, content costs are unsustainable', pct: 25, vol: 80, delta: -0.3 },
    { name: 'Consolidation will happen', pct: 20, vol: 65, delta: 0.2 },
  ]},
  { topic: 'Is Amazon too powerful?', category: 'Companies', region: 'Global', options: [
    { name: 'Yes, monopoly concerns', pct: 60, vol: 220, delta: 0.7 },
    { name: 'No, consumers benefit', pct: 28, vol: 100, delta: -0.3 },
    { name: 'Only in cloud computing', pct: 12, vol: 45, delta: 0.1 },
  ]},
]

async function main() {
  console.log(`Seeding ${POLLS.length} polls...`)

  let inserted = 0
  let skipped = 0

  for (const p of POLLS) {
    const pollId = id(p.topic)

    const { data: existing } = await supabase
      .from('polls')
      .select('id')
      .eq('id', pollId)
      .maybeSingle()

    if (existing) {
      skipped++
      continue
    }

    const { error: pollErr } = await supabase.from('polls').insert({
      id: pollId,
      topic: p.topic,
      status: 'active',
      is_live: true,
      created_by: 'system',
      tier_required: 'free',
      sources: ['reddit', 'x'],
      languages: ['en'],
      category: p.category,
      community_summary: '',
      region: p.region,
      created_at: new Date(Date.now() - Math.random() * 7 * 86400000).toISOString(),
      updated_at: new Date().toISOString(),
    })

    if (pollErr) {
      console.error(`  ✗ poll "${p.topic.slice(0, 40)}...": ${pollErr.message}`)
      continue
    }

    const optRows = p.options.map((o) => ({
      poll_id: pollId,
      name: o.name,
      percentage: o.pct,
      post_count: o.vol,
      delta_24h: o.delta,
      keywords: [],
      sentiment_score: 50,
    }))

    const { error: optErr } = await supabase.from('poll_options').insert(optRows)

    if (optErr) {
      console.error(`  ✗ options for "${p.topic.slice(0, 40)}...": ${optErr.message}`)
    } else {
      inserted++
    }
  }

  console.log(`\n✓ Done: ${inserted} inserted, ${skipped} skipped (already exist)`)
  console.log(`Total polls defined: ${POLLS.length}`)
}

main().catch(console.error)
