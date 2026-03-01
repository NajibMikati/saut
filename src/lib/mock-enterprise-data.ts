import type { Workspace, Monitor, Alert, AlertEvent, WorkspaceTopic } from '@/types/enterprise'

export const MOCK_ENTERPRISE_EMAIL = 'najibmikati1999@gmail.com'

export const MOCK_WORKSPACE: Workspace = {
  id: 'ws-mitai-001',
  user_id: 'mock-user-id',
  org_name: 'Ministry of Technology & AI (MITAI)',
  domain: 'government',
  country: 'Lebanon',
  secondary_regions: ['Middle East', 'Global'],
  logo_url: null,
  tier: 'enterprise',
  created_at: '2026-02-15T10:00:00Z',
}

export const MOCK_TOPICS: WorkspaceTopic[] = [
  { id: 't1', workspace_id: 'ws-mitai-001', topic: 'Public trust in government institutions', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
  { id: 't2', workspace_id: 'ws-mitai-001', topic: 'Digital transformation & e-government', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
  { id: 't3', workspace_id: 'ws-mitai-001', topic: 'Economic recovery & reform', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
  { id: 't4', workspace_id: 'ws-mitai-001', topic: 'Infrastructure & public services', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
]

export const MOCK_MONITORS: Monitor[] = [
  {
    id: 'mon-1',
    workspace_id: 'ws-mitai-001',
    title: "Public confidence in Lebanon's digital transformation",
    description: 'Tracks sentiment around digital government initiatives, e-services, and the national broadband plan',
    platforms: ['reddit', 'x', 'news', 'forums'],
    regions: ['Lebanon', 'Diaspora'],
    keywords: ['digital transformation', 'e-government', 'digital ID', 'broadband', 'fiber optic'],
    is_active: true,
    created_at: '2026-01-15T10:00:00Z',
  },
  {
    id: 'mon-2',
    workspace_id: 'ws-mitai-001',
    title: 'Sentiment toward MITAI & Sofrecom partnership',
    description: 'Monitors public opinion about MITAI initiatives, accelerator programs, and the Sofrecom technical partnership',
    platforms: ['x', 'news', 'reddit'],
    regions: ['Lebanon', 'Middle East'],
    keywords: ['MITAI', 'Sofrecom', 'Code for Lebanon', 'accelerator', 'gov tech'],
    is_active: true,
    created_at: '2026-02-01T10:00:00Z',
  },
  {
    id: 'mon-3',
    workspace_id: 'ws-mitai-001',
    title: 'Trust in Lebanese public institutions',
    description: 'Broad monitor for institutional trust — parliament, judiciary, municipal services, and anti-corruption efforts',
    platforms: ['reddit', 'x', 'news', 'forums'],
    regions: ['Lebanon', 'Diaspora'],
    keywords: ['trust', 'corruption', 'parliament', 'judiciary', 'reform', 'accountability'],
    is_active: true,
    created_at: '2025-12-20T10:00:00Z',
  },
]

export const MOCK_ALERTS: Alert[] = [
  {
    id: 'alert-001',
    workspace_id: 'ws-mitai-001',
    monitor_id: 'mon-3',
    type: 'velocity_spike',
    threshold: 2.0,
    channel: 'email',
    webhook_url: null,
    is_active: true,
    created_at: '2026-02-15T10:00:00Z',
  },
  {
    id: 'alert-002',
    workspace_id: 'ws-mitai-001',
    monitor_id: 'mon-2',
    type: 'sentiment_flip',
    threshold: null,
    channel: 'both',
    webhook_url: 'https://hooks.slack.com/mitai/webhook',
    is_active: true,
    created_at: '2026-02-16T14:00:00Z',
  },
]

export const MOCK_ALERT_EVENTS: AlertEvent[] = [
  {
    id: 'evt-001',
    alert_id: 'alert-001',
    poll_id: null,
    triggered_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    data: {
      type: 'velocity_spike',
      monitor: 'Trust in Lebanese public institutions',
      sentiment_drop: 12,
      velocity: 3.1,
      window_hours: 4,
      confidence: 91,
    },
    delivered: true,
  },
  {
    id: 'evt-002',
    alert_id: 'alert-002',
    poll_id: null,
    triggered_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    data: {
      type: 'polarization_shift',
      monitor: 'MITAI & Sofrecom partnership',
      support_pct: 42,
      oppose_pct: 38,
      gap_change: 15,
      window_hours: 12,
    },
    delivered: true,
  },
]

export interface MockPoll {
  id: string
  question: string
  category: string
  region: string
  options: { name: string; percentage: number; post_count: number; sentiment: number }[]
  sentiment: number
  voices: number
  velocity: number
  monitor_id: string | null
  sources_count: number
  created_at: string
  delta_24h: number
}

export const MOCK_POLLS: MockPoll[] = [
  {
    id: 'mp-001',
    question: "Is MITAI delivering on its digital transformation promise?",
    category: 'GOV',
    region: 'Lebanon',
    options: [
      { name: 'Yes, real progress is happening', percentage: 34, post_count: 144, sentiment: 78 },
      { name: 'Too early to judge', percentage: 41, post_count: 173, sentiment: 55 },
      { name: 'No, just rhetoric', percentage: 25, post_count: 106, sentiment: 31 },
    ],
    sentiment: 58,
    voices: 423,
    velocity: 2.4,
    monitor_id: 'mon-2',
    sources_count: 3,
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: -7,
  },
  {
    id: 'mp-002',
    question: 'Should Lebanon adopt a national digital ID system?',
    category: 'TECH',
    region: 'Lebanon',
    options: [
      { name: 'Yes, urgently needed', percentage: 45, post_count: 85, sentiment: 82 },
      { name: 'Only with independent privacy safeguards', percentage: 38, post_count: 72, sentiment: 68 },
      { name: 'No — too high a surveillance risk', percentage: 17, post_count: 32, sentiment: 29 },
    ],
    sentiment: 71,
    voices: 189,
    velocity: 1.2,
    monitor_id: 'mon-1',
    sources_count: 2,
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: 4,
  },
  {
    id: 'mp-003',
    question: 'Do you trust Lebanese public institutions to protect your data?',
    category: 'GOV',
    region: 'Lebanon',
    options: [
      { name: 'More than before', percentage: 18, post_count: 161, sentiment: 72 },
      { name: 'Same distrust as always', percentage: 35, post_count: 312, sentiment: 45 },
      { name: 'Less than ever', percentage: 47, post_count: 419, sentiment: 22 },
    ],
    sentiment: 44,
    voices: 892,
    velocity: 3.1,
    monitor_id: 'mon-3',
    sources_count: 4,
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: -12,
  },
  {
    id: 'mp-004',
    question: 'Is the Sofrecom-MITAI partnership benefiting ordinary citizens?',
    category: 'TECH',
    region: 'Lebanon',
    options: [
      { name: 'Yes — real technical expertise', percentage: 42, post_count: 131, sentiment: 76 },
      { name: 'Skeptical but hopeful', percentage: 35, post_count: 109, sentiment: 52 },
      { name: 'Another MoU that leads nowhere', percentage: 23, post_count: 72, sentiment: 28 },
    ],
    sentiment: 63,
    voices: 312,
    velocity: 1.5,
    monitor_id: 'mon-2',
    sources_count: 2,
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: 2,
  },
  {
    id: 'mp-005',
    question: 'Should the government prioritize AI over fixing electricity and internet?',
    category: 'ECON',
    region: 'Lebanon',
    options: [
      { name: 'AI first — leapfrog legacy systems', percentage: 22, post_count: 125, sentiment: 68 },
      { name: 'Fix the basics first', percentage: 51, post_count: 289, sentiment: 41 },
      { name: 'Invest in both simultaneously', percentage: 27, post_count: 153, sentiment: 62 },
    ],
    sentiment: 51,
    voices: 567,
    velocity: 1.8,
    monitor_id: 'mon-1',
    sources_count: 3,
    created_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: -3,
  },
  {
    id: 'mp-006',
    question: 'Is Code for Lebanon actually reducing brain drain?',
    category: 'TECH',
    region: 'Lebanon',
    options: [
      { name: 'Yes — creating local opportunities', percentage: 31, post_count: 72, sentiment: 71 },
      { name: 'Too small to make a difference', percentage: 44, post_count: 103, sentiment: 42 },
      { name: 'Brain drain is unstoppable', percentage: 25, post_count: 59, sentiment: 35 },
    ],
    sentiment: 55,
    voices: 234,
    velocity: 1.1,
    monitor_id: 'mon-2',
    sources_count: 2,
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: 1,
  },
  {
    id: 'mp-007',
    question: "Does the Lebanese diaspora trust the government's reform agenda?",
    category: 'POL',
    region: 'Diaspora',
    options: [
      { name: 'Cautiously optimistic', percentage: 23, post_count: 240, sentiment: 58 },
      { name: 'Same promises, different government', percentage: 45, post_count: 470, sentiment: 33 },
      { name: 'Completely lost trust', percentage: 32, post_count: 335, sentiment: 19 },
    ],
    sentiment: 39,
    voices: 1045,
    velocity: 2.1,
    monitor_id: 'mon-3',
    sources_count: 4,
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: -5,
  },
  {
    id: 'mp-008',
    question: "Is Lebanon's National Broadband Plan achievable by 2028?",
    category: 'INFRA',
    region: 'Lebanon',
    options: [
      { name: 'Ambitious but achievable', percentage: 28, post_count: 106, sentiment: 72 },
      { name: 'Good vision, bad execution risk', percentage: 48, post_count: 181, sentiment: 45 },
      { name: 'Completely unrealistic', percentage: 24, post_count: 91, sentiment: 21 },
    ],
    sentiment: 48,
    voices: 378,
    velocity: 1.4,
    monitor_id: 'mon-1',
    sources_count: 3,
    created_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(),
    delta_24h: -2,
  },
]

export interface MockVoice {
  id: string
  platform: string
  author: string
  handle: string
  content: string
  stance: 'Supportive' | 'Critical' | 'Neutral' | 'Divided'
  topic: string
  sentiment: number
  engagement: number
  posted_at: string
  subreddit?: string
}

export const MOCK_VOICES: MockVoice[] = [
  {
    id: 'v1',
    platform: 'Reddit',
    author: 'beirut_dev',
    handle: 'r/lebanon',
    subreddit: 'r/lebanon',
    content: "The digital ID project sounds promising in theory, but the same government that couldn't secure the voter registration database in 2024 now wants us to trust them with biometric data? We need an independent cybersecurity audit before a single citizen enrolls. Look at Estonia's X-Road — they built years of infrastructure before digital ID. We're skipping steps.",
    stance: 'Critical',
    topic: 'Digital Trust',
    sentiment: 31,
    engagement: 847,
    posted_at: new Date(Date.now() - 12 * 60 * 1000).toISOString(),
  },
  {
    id: 'v2',
    platform: 'X',
    author: 'TechLebanon',
    handle: '@TechLebanon',
    content: "MITAI Accelerator Batch 3 results are in: 12 Lebanese startups, $4.2M raised collectively, 3 with international clients. This is what happens when you let engineers run tech programs instead of politicians. Real output, not just press conferences.",
    stance: 'Supportive',
    topic: 'MITAI Sentiment',
    sentiment: 74,
    engagement: 1203,
    posted_at: new Date(Date.now() - 28 * 60 * 1000).toISOString(),
  },
  {
    id: 'v3',
    platform: 'News',
    author: "L'Orient Today",
    handle: 'today.lorientlejour.com',
    content: "Lebanon's digital transformation hinges on a workforce crisis: only 12% of government agencies meet the minimum IT staffing requirements outlined in MITAI's 2026 roadmap, according to a leaked internal assessment obtained by L'Orient Today. The gap between policy ambition and operational capacity continues to widen.",
    stance: 'Neutral',
    topic: 'Digital Infrastructure',
    sentiment: 60,
    engagement: 5420,
    posted_at: new Date(Date.now() - 45 * 60 * 1000).toISOString(),
  },
  {
    id: 'v4',
    platform: 'Reddit',
    author: 'reform_skeptic',
    handle: 'r/lebanon',
    subreddit: 'r/lebanon',
    content: "I've lived through every 'new era' since 2005. Siniora's Paris III, Hariri's CEDRE, now MITAI's digital transformation. The playbook is always the same: announce, get international funding, hire French consultants, produce a report, nothing changes on the ground. Wake me up when there's an actual audited result that affects my daily life.",
    stance: 'Critical',
    topic: 'Public Trust',
    sentiment: 18,
    engagement: 634,
    posted_at: new Date(Date.now() - 1.5 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'v5',
    platform: 'X',
    author: 'Dr. Maya Khoury',
    handle: '@DrMayaKhoury',
    content: "Code for Lebanon just graduated its first cohort: 23 software engineers, all employed locally, average salary 3× the public sector. Small scale? Yes. But proof that retention programs work when designed by people who understand the tech labor market, not bureaucrats.",
    stance: 'Supportive',
    topic: 'Tech Talent',
    sentiment: 81,
    engagement: 892,
    posted_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'v6',
    platform: 'Forums',
    author: 'PolicyAnalyst_ME',
    handle: 'mideastforum.org',
    content: "The question isn't whether Lebanon needs digital infrastructure — every country does. The question is whether the same sectarian power-sharing system that paralyzed every previous reform will allow MITAI to actually execute. The minister has good intentions, but the committee system will water everything down into a compromise that satisfies everyone politically and achieves nothing technically.",
    stance: 'Divided',
    topic: 'Political Will',
    sentiment: 42,
    engagement: 312,
    posted_at: new Date(Date.now() - 3 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'v7',
    platform: 'X',
    author: 'Lebanese Diaspora Network',
    handle: '@LebDiaspora',
    content: "$7.2B in annual remittances from the diaspora. Zero transparency on how it's spent. The new 'diaspora engagement portal' is nice PR but until there's an independent audit of public spending, we're not investing in government programs. Show receipts, not PowerPoints.",
    stance: 'Critical',
    topic: 'Diaspora Trust',
    sentiment: 25,
    engagement: 2100,
    posted_at: new Date(Date.now() - 4 * 60 * 60 * 1000).toISOString(),
  },
  {
    id: 'v8',
    platform: 'News',
    author: 'The Daily Star',
    handle: 'dailystar.com.lb',
    content: "In a rare show of fiscal transparency, MITAI published its complete Q1 2026 spending report — including contractor payments, travel expenses, and vendor selections. It is the first Lebanese government body to do so voluntarily. The move was praised by Transparency International's Beirut chapter as 'a meaningful step toward accountability.'",
    stance: 'Supportive',
    topic: 'Transparency',
    sentiment: 79,
    engagement: 3800,
    posted_at: new Date(Date.now() - 5 * 60 * 60 * 1000).toISOString(),
  },
]

export function generateTrendData(baseSentiment: number, days: number = 30): { date: string; sentiment: number; supportive: number; critical: number; neutral: number }[] {
  const data: { date: string; sentiment: number; supportive: number; critical: number; neutral: number }[] = []
  let current = baseSentiment
  for (let i = days; i >= 0; i--) {
    const d = new Date()
    d.setDate(d.getDate() - i)
    current += (Math.random() - 0.5) * 6
    current = Math.max(10, Math.min(90, current))
    const supportive = Math.round(current * 0.6 + Math.random() * 10)
    const critical = Math.round((100 - current) * 0.6 + Math.random() * 10)
    data.push({
      date: d.toISOString().split('T')[0]!,
      sentiment: Math.round(current),
      supportive,
      critical,
      neutral: Math.max(0, 100 - supportive - critical),
    })
  }
  return data
}

export function generateVelocityData(days: number = 14): { date: string; value: number; status: 'stable' | 'elevated' | 'spike' }[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date()
    d.setDate(d.getDate() - (days - 1 - i))
    const value = 0.8 + Math.random() * 2.5
    return {
      date: d.toISOString().split('T')[0]!,
      value: Math.round(value * 10) / 10,
      status: value > 2.5 ? 'spike' as const : value > 1.5 ? 'elevated' as const : 'stable' as const,
    }
  })
}
