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
  clerk_org_id: null,
  created_at: '2026-02-15T10:00:00Z',
}

export const MOCK_TOPICS: WorkspaceTopic[] = [
  { id: 't1', workspace_id: 'ws-mitai-001', topic: 'Digital identity & e-government services', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
  { id: 't2', workspace_id: 'ws-mitai-001', topic: 'Institutional trust & rule of law', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
  { id: 't3', workspace_id: 'ws-mitai-001', topic: 'Infrastructure & public services', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
  { id: 't4', workspace_id: 'ws-mitai-001', topic: 'Economic & fiscal reform', is_custom: false, created_at: '2026-02-15T10:00:00Z' },
]

export const MOCK_MONITORS: Monitor[] = [
  {
    id: 'mon-1',
    workspace_id: 'ws-mitai-001',
    title: 'Digital Government & E-Services',
    description: 'Tracks sentiment on biometric ID rollout, digital land registry, and e-government platforms',
    platforms: ['reddit', 'x', 'news', 'forums'],
    regions: ['Lebanon', 'Diaspora'],
    keywords: ['biometric ID', 'digital ID', 'land registry', 'cadastral', 'e-government', 'Service Lebanon'],
    is_active: true,
    color: '#22c55e',
    created_at: '2026-01-15T10:00:00Z',
  },
  {
    id: 'mon-2',
    workspace_id: 'ws-mitai-001',
    title: 'MITAI Policy & Tech Partnerships',
    description: 'Monitors opinion on MITAI programs, Sofrecom partnership, Code for Lebanon, accelerator results, and telecom reform',
    platforms: ['x', 'news', 'reddit'],
    regions: ['Lebanon', 'Middle East'],
    keywords: ['MITAI', 'Sofrecom', 'Code for Lebanon', 'accelerator', 'telecom', 'Ogero', '5G'],
    is_active: true,
    color: '#8b5cf6',
    created_at: '2026-02-01T10:00:00Z',
  },
  {
    id: 'mon-3',
    workspace_id: 'ws-mitai-001',
    title: 'Institutional Trust & Rule of Law',
    description: 'Broad monitor for trust in public institutions, judiciary independence, anti-corruption, and accountability',
    platforms: ['reddit', 'x', 'news', 'forums'],
    regions: ['Lebanon', 'Diaspora'],
    keywords: ['trust', 'corruption', 'judiciary', 'Bitar', 'accountability', 'transparency', 'parliament'],
    is_active: true,
    color: '#ef4444',
    created_at: '2025-12-20T10:00:00Z',
  },
]

export const MOCK_ALERTS: Alert[] = [
  { id: 'alert-001', workspace_id: 'ws-mitai-001', monitor_id: 'mon-3', type: 'velocity_spike', threshold: 2.0, channel: 'email', webhook_url: null, is_active: true, created_at: '2026-02-15T10:00:00Z' },
  { id: 'alert-002', workspace_id: 'ws-mitai-001', monitor_id: 'mon-2', type: 'sentiment_flip', threshold: null, channel: 'both', webhook_url: 'https://hooks.slack.com/mitai/webhook', is_active: true, created_at: '2026-02-16T14:00:00Z' },
]

export const MOCK_ALERT_EVENTS: AlertEvent[] = [
  {
    id: 'evt-001', alert_id: 'alert-001', poll_id: null,
    triggered_at: new Date(Date.now() - 2 * 60 * 60 * 1000).toISOString(),
    data: { type: 'velocity_spike', monitor: 'Institutional Trust & Rule of Law', sentiment_drop: 14, velocity: 3.4, window_hours: 4, confidence: 93 },
    delivered: true,
    status: 'active' as const,
  },
  {
    id: 'evt-002', alert_id: 'alert-002', poll_id: null,
    triggered_at: new Date(Date.now() - 6 * 60 * 60 * 1000).toISOString(),
    data: { type: 'polarization_shift', monitor: 'MITAI Policy & Tech Partnerships', support_pct: 42, oppose_pct: 38, gap_change: 15, window_hours: 12 },
    delivered: true,
    status: 'active' as const,
  },
]

/* ─────────────────────────── POLLS ─────────────────────────────────── */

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
    question: 'Should Lebanon implement a national biometric ID system?',
    category: 'TECH',
    region: 'Lebanon',
    options: [
      { name: 'Yes, essential for modern governance', percentage: 38, post_count: 474, sentiment: 78 },
      { name: 'Only with an independent data protection law', percentage: 41, post_count: 511, sentiment: 62 },
      { name: 'No — the government cannot be trusted with biometric data', percentage: 21, post_count: 262, sentiment: 22 },
    ],
    sentiment: 62, voices: 1247, velocity: 1.8, monitor_id: 'mon-1', sources_count: 4,
    created_at: new Date(Date.now() - 3 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: 3,
  },
  {
    id: 'mp-002',
    question: 'Do you trust Lebanese public institutions to safeguard citizen data?',
    category: 'GOV',
    region: 'Lebanon',
    options: [
      { name: 'Yes, institutions are improving', percentage: 14, post_count: 295, sentiment: 71 },
      { name: 'Only certain agencies — not all', percentage: 29, post_count: 610, sentiment: 48 },
      { name: 'Absolutely not', percentage: 57, post_count: 1198, sentiment: 15 },
    ],
    sentiment: 28, voices: 2103, velocity: 3.4, monitor_id: 'mon-3', sources_count: 4,
    created_at: new Date(Date.now() - 5 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: -14,
  },
  {
    id: 'mp-003',
    question: 'Should Lebanon accept IMF conditions for financial sector reform?',
    category: 'ECON',
    region: 'Lebanon',
    options: [
      { name: 'Yes — we need external accountability', percentage: 47, post_count: 889, sentiment: 68 },
      { name: 'Negotiate specific terms, reject blanket conditions', percentage: 31, post_count: 586, sentiment: 52 },
      { name: 'No — protect national sovereignty', percentage: 22, post_count: 416, sentiment: 28 },
    ],
    sentiment: 56, voices: 1891, velocity: 2.1, monitor_id: null, sources_count: 4,
    created_at: new Date(Date.now() - 6 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: -3,
  },
  {
    id: 'mp-004',
    question: 'Has the government made real progress on electricity reform?',
    category: 'INFRA',
    region: 'Lebanon',
    options: [
      { name: 'Yes, noticeable improvement', percentage: 19, post_count: 649, sentiment: 74 },
      { name: 'Some progress but far from enough', percentage: 34, post_count: 1160, sentiment: 44 },
      { name: 'No — still the same 3 hours of EDL', percentage: 47, post_count: 1603, sentiment: 14 },
    ],
    sentiment: 31, voices: 3412, velocity: 1.4, monitor_id: null, sources_count: 4,
    created_at: new Date(Date.now() - 2 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: -2,
  },
  {
    id: 'mp-005',
    question: 'Should the telecom sector (Ogero, MIC1/MIC2) be privatized?',
    category: 'TECH',
    region: 'Lebanon',
    options: [
      { name: 'Yes, full privatization with competition', percentage: 52, post_count: 513, sentiment: 72 },
      { name: 'Partial privatization with regulatory oversight', percentage: 33, post_count: 326, sentiment: 58 },
      { name: 'No — keep telecommunications public', percentage: 15, post_count: 148, sentiment: 31 },
    ],
    sentiment: 64, voices: 987, velocity: 1.5, monitor_id: 'mon-2', sources_count: 3,
    created_at: new Date(Date.now() - 4 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: 2,
  },
  {
    id: 'mp-006',
    question: 'Is the Lebanese judiciary operating independently from political parties?',
    category: 'GOV',
    region: 'Lebanon',
    options: [
      { name: 'Yes, more independent now than before', percentage: 8, post_count: 132, sentiment: 68 },
      { name: 'Some judges resist pressure, but it is systemic', percentage: 27, post_count: 447, sentiment: 42 },
      { name: 'No — fully controlled by political blocs', percentage: 65, post_count: 1075, sentiment: 12 },
    ],
    sentiment: 19, voices: 1654, velocity: 2.8, monitor_id: 'mon-3', sources_count: 4,
    created_at: new Date(Date.now() - 7 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: -6,
  },
  {
    id: 'mp-007',
    question: 'Should Lebanon create a unified digital land registry?',
    category: 'TECH',
    region: 'Lebanon',
    options: [
      { name: 'Yes — essential for reducing property fraud', percentage: 61, post_count: 502, sentiment: 82 },
      { name: 'Good idea but implementation will be corrupted', percentage: 28, post_count: 230, sentiment: 44 },
      { name: 'The current system works fine', percentage: 11, post_count: 91, sentiment: 29 },
    ],
    sentiment: 71, voices: 823, velocity: 1.1, monitor_id: 'mon-1', sources_count: 3,
    created_at: new Date(Date.now() - 8 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: 1,
  },
  {
    id: 'mp-008',
    question: 'Do you support decentralizing municipal services from Beirut?',
    category: 'POL',
    region: 'Lebanon',
    options: [
      { name: 'Yes — regions deserve autonomy over local services', percentage: 44, post_count: 508, sentiment: 72 },
      { name: 'Only for certain services, not all', percentage: 35, post_count: 405, sentiment: 55 },
      { name: 'No — it will deepen sectarian divisions', percentage: 21, post_count: 243, sentiment: 28 },
    ],
    sentiment: 58, voices: 1156, velocity: 1.3, monitor_id: null, sources_count: 4,
    created_at: new Date(Date.now() - 9 * 24 * 60 * 60 * 1000).toISOString(), delta_24h: 0,
  },
]

/* ─────────────────────────── VOICES ────────────────────────────────── */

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

const m = (mins: number) => new Date(Date.now() - mins * 60 * 1000).toISOString()
const h = (hrs: number) => new Date(Date.now() - hrs * 60 * 60 * 1000).toISOString()

export const MOCK_VOICES: MockVoice[] = [
  // ── Biometric ID ──────────────────────────────────────
  { id: 'v01', platform: 'Reddit', author: 'beirut_engineer', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "I work in cybersecurity and I've reviewed the draft specs for the biometric ID. The architecture is solid — decentralized model similar to India's Aadhaar but with better privacy controls. My concern isn't the tech, it's operational security. Who's doing background checks on the people with admin access?", stance: 'Divided', topic: 'Biometric ID', sentiment: 55, engagement: 423, posted_at: m(8) },
  { id: 'v02', platform: 'Reddit', author: 'privacy_first_lb', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Yalla here we go again. The government that still uses Windows XP in most ministries wants to collect our fingerprints and iris scans. The Nufous office in Tripoli still loses paper files and we're giving them biometric data? Ma fi thiqeh.", stance: 'Critical', topic: 'Biometric ID', sentiment: 18, engagement: 891, posted_at: m(22) },
  { id: 'v03', platform: 'X', author: 'Nadia Hassan', handle: '@NadiaHassanLB', content: "New: MITAI's biometric ID pilot in Mount Lebanon processed 12,000 residents in 3 weeks with 97.3% accuracy. But digital rights groups flag the data retention policy hasn't been published yet.", stance: 'Neutral', topic: 'Biometric ID', sentiment: 52, engagement: 1340, posted_at: m(35) },
  { id: 'v04', platform: 'X', author: 'TechLebanon', handle: '@TechLebanon', content: "The biometric ID isn't perfect, but it's the only way to fix ghost employees in the public sector, eliminate duplicate voter registrations, and modernize social security. Perfect is the enemy of good.", stance: 'Supportive', topic: 'Biometric ID', sentiment: 74, engagement: 2103, posted_at: m(48) },
  { id: 'v05', platform: 'News', author: "L'Orient Today", handle: 'today.lorientlejour.com', content: "Lebanon's proposed biometric ID system draws praise from the World Bank for its technical design, but Amnesty International's Beirut office raised concerns about the absence of a comprehensive data protection law. The bill has been stuck in parliamentary committee since November 2025.", stance: 'Neutral', topic: 'Biometric ID', sentiment: 50, engagement: 5420, posted_at: h(1) },
  { id: 'v06', platform: 'News', author: 'Executive Magazine', handle: 'executive-magazine.com', content: "The business case for national digital ID: Lebanon loses an estimated $340M annually to identity fraud in banking, insurance, and government benefits. The question isn't whether to build it, but whether the political class will allow a system that makes patronage networks transparent.", stance: 'Neutral', topic: 'Biometric ID', sentiment: 58, engagement: 3200, posted_at: h(2) },
  { id: 'v07', platform: 'Forums', author: 'cybersec_ME', handle: 'mideastforum.org', content: "I've consulted on digital ID in Jordan and UAE. Lebanon's draft is technically comparable. The gap is institutional capacity — you need 24/7 SecOps, incident response, regular pen testing. MITAI budgeted for the build but not ongoing security. That's where projects like this fail.", stance: 'Divided', topic: 'Biometric ID', sentiment: 45, engagement: 289, posted_at: h(3) },
  { id: 'v08', platform: 'Reddit', author: 'aub_cs_grad', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Applied at MITAI for the ID project. They actually have a real technical interview — coding challenges, system design. First time a government job didn't start with wasta. My friend works there, they recruited from Google and Amazon's Beirut offices.", stance: 'Supportive', topic: 'Biometric ID', sentiment: 78, engagement: 567, posted_at: h(4) },

  // ── Institutional Trust ────────────────────────────────
  { id: 'v09', platform: 'Reddit', author: 'reform_skeptic', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "I've lived through every 'new era' since Taif. Hariri's Paris III, the Saudi initiative, CEDRE, now MITAI. The playbook never changes: announce, get international funding, hire French consultants, produce a glossy report, nothing changes on the ground. Bas khalas.", stance: 'Critical', topic: 'Institutional Trust', sentiment: 12, engagement: 1456, posted_at: m(15) },
  { id: 'v10', platform: 'X', author: 'Lebanese Diaspora Network', handle: '@LebDiaspora', content: "$7.2B in annual remittances. Zero transparency on how it's spent. The 'diaspora engagement portal' is nice PR but until there's an independent audit of public spending, we're redirecting support to local NGOs with published financials.", stance: 'Critical', topic: 'Institutional Trust', sentiment: 20, engagement: 4200, posted_at: m(42) },
  { id: 'v11', platform: 'News', author: 'An-Nahar English', handle: 'english.annahar.com', content: "A new poll by Information International shows only 11% of Lebanese citizens express confidence in public institutions — the lowest figure since tracking began in 2006. Among respondents aged 18-30, it drops to 6%.", stance: 'Neutral', topic: 'Institutional Trust', sentiment: 15, engagement: 6100, posted_at: h(1.5) },
  { id: 'v12', platform: 'Reddit', author: 'expat_dubai_lb', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Left after the explosion in 2020. I watch from Dubai and nothing surprises me. My parents still can't access their bank deposits. The system isn't broken — it's working exactly as designed for the people at the top.", stance: 'Critical', topic: 'Institutional Trust', sentiment: 10, engagement: 923, posted_at: h(2) },
  { id: 'v13', platform: 'X', author: 'Hassan Chamoun', handle: '@HassanChamoun', content: "Spent 4 months getting a building permit through MITAI's online portal. 47 visits. 3 offices. 6 stamps. The 'digital transformation' is adding a QR code to the same broken process.", stance: 'Critical', topic: 'Institutional Trust', sentiment: 16, engagement: 3800, posted_at: h(3) },
  { id: 'v14', platform: 'Forums', author: 'governance_watch', handle: 'mideastforum.org', content: "The trust deficit isn't fixable with technology alone. Estonia succeeded not because of X-Road but because they had genuine political consensus to rebuild after independence. Lebanon's political class has no incentive to make government efficient — inefficiency IS how they distribute patronage.", stance: 'Divided', topic: 'Institutional Trust', sentiment: 38, engagement: 445, posted_at: h(5) },
  { id: 'v15', platform: 'Reddit', author: 'achrafieh_local', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Actually had a positive experience at the Service Lebanon center in Ashrafieh. Got my criminal record certificate in 20 minutes instead of 3 days. It's not all doom — some services ARE improving. But it's an island of progress in an ocean of dysfunction.", stance: 'Supportive', topic: 'Institutional Trust', sentiment: 65, engagement: 734, posted_at: h(6) },
  { id: 'v16', platform: 'X', author: 'Jane Frangié', handle: '@JaneLBCI', content: "Exclusive: Internal survey shows 68% of government employees believe their own ministry is 'not ready' for MITAI's digital transformation push. Most cited reason: 'our supervisors don't use computers.'", stance: 'Critical', topic: 'Institutional Trust', sentiment: 22, engagement: 5600, posted_at: h(7) },

  // ── IMF Reform ─────────────────────────────────────────
  { id: 'v17', platform: 'News', author: "L'Orient Today", handle: 'today.lorientlejour.com', content: "IMF staff-level agreement reached on $3B Extended Fund Facility contingent on banking sector restructuring, capital controls legislation, BDL audit completion, and electricity tariff reform. Officials describe terms as 'challenging but unavoidable.'", stance: 'Neutral', topic: 'IMF Reform', sentiment: 52, engagement: 8400, posted_at: m(55) },
  { id: 'v18', platform: 'Reddit', author: 'econ_aub', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "The IMF conditions are reasonable if you read the LOI. Banking restructuring would wipe out politically-connected shareholders — that's why parliament is blocking it. It's not about sovereignty, it's about protecting the oligarchy's deposits.", stance: 'Supportive', topic: 'IMF Reform', sentiment: 68, engagement: 1123, posted_at: h(1) },
  { id: 'v19', platform: 'X', author: 'Karim Émile Bitar', handle: '@KarimEmileBitar', content: "The IMF isn't asking Lebanon to do anything it shouldn't have done 10 years ago. Pass a budget. Audit the central bank. Restructure insolvent banks. Charge real prices for electricity. This is basic governance, not colonialism.", stance: 'Supportive', topic: 'IMF Reform', sentiment: 72, engagement: 6700, posted_at: h(2) },
  { id: 'v20', platform: 'News', author: 'Executive Magazine', handle: 'executive-magazine.com', content: "73% of private sector leaders surveyed by the Association of Lebanese Industrialists favor accepting IMF conditions despite political resistance. 'The alternative — continued free fall — is worse,' said one prominent Beirut industrialist.", stance: 'Neutral', topic: 'IMF Reform', sentiment: 62, engagement: 2900, posted_at: h(4) },
  { id: 'v21', platform: 'Forums', author: 'fiscal_hawk', handle: 'mideastforum.org', content: "The IMF deal unlocks $11B in frozen CEDRE funds, restores correspondent banking, and gets Lebanon off the FATF grey list. The economic cost of NOT accepting is 10× the cost of accepting. This is arithmetic, not ideology.", stance: 'Supportive', topic: 'IMF Reform', sentiment: 75, engagement: 378, posted_at: h(6) },
  { id: 'v22', platform: 'Reddit', author: 'lira_tracker', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "The lira went from 1,500 to 89,000 since the crisis. My savings are worth 2% of what they were. At this point I'll accept literally any reform plan that stops the bleeding. IMF, World Bank, aliens — anyone with a plan and a timeline.", stance: 'Supportive', topic: 'IMF Reform', sentiment: 58, engagement: 2340, posted_at: h(8) },

  // ── Electricity ────────────────────────────────────────
  { id: 'v23', platform: 'Reddit', author: 'generator_victim', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Generator subscription: $250/month for 10 amps. EDL gives us 4 hours on a good day. So I'm paying $250/month for the privilege of having electricity like a normal country. In 2026. And they wonder why 40% of the population wants to emigrate.", stance: 'Critical', topic: 'Electricity', sentiment: 8, engagement: 3200, posted_at: m(18) },
  { id: 'v24', platform: 'X', author: 'EDL Updates', handle: '@EDL_Updates', content: "EDL proudly announces: electricity supply increased to 4 hours in Beirut! Meanwhile Seoul apologizes when WiFi drops for 30 seconds on the subway. We are not the same.", stance: 'Critical', topic: 'Electricity', sentiment: 14, engagement: 8900, posted_at: m(32) },
  { id: 'v25', platform: 'Reddit', author: 'solar_convert', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Installed 3kW rooftop solar last year. Cost: $3,800. Generator bill went from $200/mo to $40. ROI in 14 months. The real electricity reform isn't coming from the government — it's happening household by household on every rooftop in Lebanon.", stance: 'Supportive', topic: 'Electricity', sentiment: 72, engagement: 1890, posted_at: h(1) },
  { id: 'v26', platform: 'News', author: 'The Daily Star', handle: 'dailystar.com.lb', content: "Lebanon's electricity production reached 1,800MW in February 2026, up from 1,200MW in 2024, following the Zahrani and Deir Ammar power barges. The government targets 24/7 supply by 2028, but energy analysts call the timeline 'optimistic at best.'", stance: 'Neutral', topic: 'Electricity', sentiment: 48, engagement: 4500, posted_at: h(2) },
  { id: 'v27', platform: 'X', author: 'Lebanon Energy Watch', handle: '@EnergyLebanon', content: "Data: Solar installations grew 340% in 2025. Over 50,000 households now have rooftop panels. Citizen-led infrastructure development happening DESPITE the government, not because of it.", stance: 'Supportive', topic: 'Electricity', sentiment: 70, engagement: 3400, posted_at: h(3) },
  { id: 'v28', platform: 'Reddit', author: 'tripoli_north', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "In the north we get 2 hours of EDL on a good day. Beirut gets 6-8. The regional disparity is criminal. We pay the same (lol) taxes but get half the service. And people in Ashrafieh think the crisis is over because THEY got more hours.", stance: 'Critical', topic: 'Electricity', sentiment: 15, engagement: 1560, posted_at: h(5) },
  { id: 'v29', platform: 'Forums', author: 'energy_analyst', handle: 'mideastforum.org', content: "The electricity crisis is fundamentally fiscal: EDL's tariff hasn't been adjusted since 1994. At current rates, each kWh costs the treasury $0.27 in subsidies. Until tariffs reflect real costs, no infrastructure investment will fix the sector. This is econ 101.", stance: 'Neutral', topic: 'Electricity', sentiment: 45, engagement: 567, posted_at: h(7) },
  { id: 'v30', platform: 'X', author: 'Ishaq Saadé', handle: '@IshaqSaade', content: "I'm an electrical engineer who's worked on grid modernization in 3 countries. Lebanon's grid isn't beyond saving but needs $5B and 8 years of sustained investment. The tech exists. The question is political will and whether procurement stays clean.", stance: 'Divided', topic: 'Electricity', sentiment: 52, engagement: 1200, posted_at: h(9) },

  // ── Telecom ────────────────────────────────────────────
  { id: 'v31', platform: 'Reddit', author: 'dev_remote_lb', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "I work remotely for a European company. Internet drops 3-4 times daily. Lost a client during a Zoom presentation because of a disconnection. Fiber is on my street in Hamra but Ogero says 'no capacity.' Paying first-world prices for dial-up quality.", stance: 'Critical', topic: 'Telecom', sentiment: 12, engagement: 2100, posted_at: m(25) },
  { id: 'v32', platform: 'X', author: 'Telecom Reform LB', handle: '@TelecomReformLB', content: "Lebanon mobile data: $7.4/GB. UAE: $0.88. Jordan: $1.20. We're paying 6× the regional average for worse service. Privatization isn't optional — it's economic survival for every freelancer and remote worker in this country.", stance: 'Supportive', topic: 'Telecom', sentiment: 68, engagement: 4100, posted_at: h(1) },
  { id: 'v33', platform: 'News', author: 'Executive Magazine', handle: 'executive-magazine.com', content: "Telecom privatization resurfaced after a leaked cabinet memo showed Ogero's operational costs exceed revenue by $180M annually. Both mobile operators are profitable but prices remain high due to no competition in fixed-line infrastructure.", stance: 'Neutral', topic: 'Telecom', sentiment: 55, engagement: 3600, posted_at: h(3) },
  { id: 'v34', platform: 'Reddit', author: 'gamer_lb', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "40ms ping to EU servers in 2026. My friends in Amman get 8ms. We literally cannot compete in the digital economy. Every developer I know who hasn't left is planning to. This isn't just about gaming — remote work is impossible at these speeds.", stance: 'Critical', topic: 'Telecom', sentiment: 18, engagement: 1340, posted_at: h(4) },
  { id: 'v35', platform: 'X', author: 'Ogero Customer', handle: '@OgeroCustomer1', content: "Day 12 waiting for a line repair. Called 1515 nine times. Transferred 6 times. Agent said 'be patient, high demand.' Brother, there's been 'high demand' since 2019. At what point is it just called not doing your job?", stance: 'Critical', topic: 'Telecom', sentiment: 10, engagement: 5800, posted_at: h(6) },
  { id: 'v36', platform: 'Forums', author: 'telecom_watch', handle: 'mideastforum.org', content: "Privatization should be phased: (1) open fixed-line competition, (2) auction 5G spectrum independently of existing operators, (3) separate infrastructure from service provision. Kuwait did this in 2003-2008 and it's a good template for Lebanon's scale.", stance: 'Supportive', topic: 'Telecom', sentiment: 68, engagement: 312, posted_at: h(8) },

  // ── Judiciary ──────────────────────────────────────────
  { id: 'v37', platform: 'Reddit', author: 'law_usj', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Law student at USJ. In constitutional law class the professor openly says the judiciary 'serves political interests.' This isn't conspiracy — it's taught in Lebanese law schools. Article 20 of the constitution guarantees independence. Reality guarantees the opposite.", stance: 'Critical', topic: 'Judiciary', sentiment: 14, engagement: 892, posted_at: m(40) },
  { id: 'v38', platform: 'X', author: 'August 4 Justice', handle: '@Aug4Justice', content: "1,400 days since the Beirut explosion. No accountability. Judge Bitar suspended. Evidence rooms sealed. Victims' families still waiting. The judiciary isn't slow — it's deliberately obstructed.", stance: 'Critical', topic: 'Judiciary', sentiment: 8, engagement: 12400, posted_at: h(1) },
  { id: 'v39', platform: 'News', author: "L'Orient Today", handle: 'today.lorientlejour.com', content: "Latest Judicial Council appointments drew criticism from legal advocacy groups: 8 of 10 new judges have direct affiliations with parliamentary blocs. 'This is not judicial independence,' said the head of the Beirut Bar Association.", stance: 'Neutral', topic: 'Judiciary', sentiment: 22, engagement: 7200, posted_at: h(3) },
  { id: 'v40', platform: 'Reddit', author: 'aug4_family', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "My brother was killed at the port. 4 years and $30,000 in legal fees. Investigation blocked 14 times by political immunity claims. When people ask if I trust Lebanese institutions, I don't have words anymore. Just exhaustion.", stance: 'Critical', topic: 'Judiciary', sentiment: 5, engagement: 4500, posted_at: h(5) },
  { id: 'v41', platform: 'X', author: 'Lebanese Law Society', handle: '@LebLawSociety', content: "Lebanon signed but never ratified the UN Convention Against Corruption. No witness protection. No plea bargaining. No asset recovery mechanism. The legal infrastructure for accountability literally doesn't exist.", stance: 'Critical', topic: 'Judiciary', sentiment: 18, engagement: 2800, posted_at: h(7) },

  // ── Land Registry ──────────────────────────────────────
  { id: 'v42', platform: 'Reddit', author: 'diaspora_property', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "My family owns land in Keserwan. Grandfather's deed is handwritten in Ottoman Turkish from 1903. Cadastral office 'lost' the file in 2019. Someone has built on our plot. A digital registry would have prevented this. Every diaspora family I know has a similar story.", stance: 'Supportive', topic: 'Land Registry', sentiment: 72, engagement: 1890, posted_at: h(2) },
  { id: 'v43', platform: 'X', author: 'Cadastral Reform', handle: '@CadastralReformLB', content: "Lebanon's property system: Ottoman records, French mandate overlays, post-independence patches. 150 years of paper. A corruption goldmine because no one can verify ownership without physically visiting 3 offices and bribing someone.", stance: 'Supportive', topic: 'Land Registry', sentiment: 65, engagement: 2300, posted_at: h(4) },
  { id: 'v44', platform: 'News', author: 'The Daily Star', handle: 'dailystar.com.lb', content: "MITAI's digital land registry pilot in Metn processed 4,200 property records in its first month, discovering 340 duplicate registrations and 89 ownership conflicts. Nationwide rollout could generate $50M in recovered tax revenue.", stance: 'Supportive', topic: 'Land Registry', sentiment: 78, engagement: 4100, posted_at: h(6) },
  { id: 'v45', platform: 'Reddit', author: 'real_estate_lb', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "The digital land registry is the single most important reform. It would: end property fraud, enable mortgage markets, increase tax revenue, protect diaspora property, reduce court backlogs by 30%. Why hasn't it happened? The people blocking it profit from the opacity.", stance: 'Supportive', topic: 'Land Registry', sentiment: 75, engagement: 1230, posted_at: h(8) },

  // ── Decentralization ───────────────────────────────────
  { id: 'v46', platform: 'Reddit', author: 'saida_south', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Saida municipality can't fix a pothole without Interior Ministry approval from Beirut. We collect taxes but 80% goes to the central government. We're funding Beirut's recovery with our money while our roads crumble. Decentralize everything.", stance: 'Supportive', topic: 'Decentralization', sentiment: 68, engagement: 934, posted_at: m(30) },
  { id: 'v47', platform: 'X', author: 'Municipal Reform', handle: '@MuniReformLB', content: "Decentralization isn't about weakening the state — it's about making it work. Switzerland has 26 cantons and is one of the best-governed on earth. Lebanon already has confessional power distribution; make it geographic and functional instead of sectarian and opaque.", stance: 'Supportive', topic: 'Decentralization', sentiment: 72, engagement: 1800, posted_at: h(2) },
  { id: 'v48', platform: 'News', author: 'An-Nahar English', handle: 'english.annahar.com', content: "The decentralization bill, first proposed in 2014, has been revised 7 times but never voted on. Latest version gives municipalities control over local planning, waste management, and minor infrastructure — services Beirut currently controls for all 1,108 municipalities.", stance: 'Neutral', topic: 'Decentralization', sentiment: 50, engagement: 3200, posted_at: h(4) },
  { id: 'v49', platform: 'Reddit', author: 'akkar_north', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "I live in a village in Akkar. Nearest government office: 2 hours away. Roads not maintained since 2017. School has no heating. Someone in Beirut who's never visited decides our budget. Decentralization isn't a luxury — it's basic dignity for everyone outside the capital.", stance: 'Supportive', topic: 'Decentralization', sentiment: 62, engagement: 1670, posted_at: h(6) },
  { id: 'v50', platform: 'Forums', author: 'policy_analyst_ME', handle: 'mideastforum.org', content: "The decentralization debate always stalls on the fear of empowering sectarian cantons. But the current system ALREADY does that through informal power sharing. Formal decentralization at least brings transparency, accountability, and democratic participation at the local level.", stance: 'Divided', topic: 'Decentralization', sentiment: 58, engagement: 445, posted_at: h(8) },

  // ── Cross-cutting / MITAI specific ─────────────────────
  { id: 'v51', platform: 'X', author: 'Dr. Maya Khoury', handle: '@DrMayaKhoury', content: "Code for Lebanon graduated 23 engineers. All employed locally. Average salary 3× public sector. Small? Yes. But proof that retention works when programs are designed by engineers who understand the labor market, not bureaucrats.", stance: 'Supportive', topic: 'MITAI Policy', sentiment: 81, engagement: 2900, posted_at: h(2) },
  { id: 'v52', platform: 'News', author: 'The Daily Star', handle: 'dailystar.com.lb', content: "MITAI published its complete Q1 2026 spending report — contractor payments, travel, vendor selections — the first Lebanese government body to do so voluntarily. Transparency International's Beirut chapter called it 'a meaningful step toward accountability.'", stance: 'Supportive', topic: 'MITAI Policy', sentiment: 79, engagement: 4800, posted_at: h(5) },
  { id: 'v53', platform: 'Reddit', author: 'techbro_hamra', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Applied for a job at MITAI. They have a real technical interview: coding challenges, system design, behavioral. First time I've applied for a government role that didn't start and end with wasta. Whatever you think of MITAI, their hiring process is legit.", stance: 'Supportive', topic: 'MITAI Policy', sentiment: 76, engagement: 678, posted_at: h(3) },
  { id: 'v54', platform: 'X', author: 'InfraLB', handle: '@InfraLB', content: "Beirut-Tripoli fiber backbone: 78% complete. 10Gbps capacity. On schedule and on budget. It IS possible to build infrastructure in Lebanon. You just need to keep politicians away from procurement.", stance: 'Supportive', topic: 'Telecom', sentiment: 74, engagement: 3100, posted_at: h(4) },
  { id: 'v55', platform: 'Reddit', author: 'bekaa_farmer', handle: 'r/lebanon', subreddit: 'r/lebanon', content: "Everyone in Beirut talks about digital IDs and AI. I just want running water that doesn't have to be trucked in. The digital divide is meaningless when there's a physical services divide. Fix electricity and water first, then talk to me about blockchains.", stance: 'Critical', topic: 'Infrastructure', sentiment: 22, engagement: 2340, posted_at: h(10) },
]

/* ─────────────────────────── GENERATORS ────────────────────────────── */

export function generateTrendData(baseSentiment: number, days: number = 30): { date: string; sentiment: number; supportive: number; critical: number; neutral: number }[] {
  const data: { date: string; sentiment: number; supportive: number; critical: number; neutral: number }[] = []
  let current = baseSentiment
  for (let i = days; i >= 0; i--) {
    const d = new Date(); d.setDate(d.getDate() - i)
    current += (Math.random() - 0.5) * 6
    current = Math.max(10, Math.min(90, current))
    const supportive = Math.round(current * 0.6 + Math.random() * 10)
    const critical = Math.round((100 - current) * 0.6 + Math.random() * 10)
    data.push({ date: d.toISOString().split('T')[0]!, sentiment: Math.round(current), supportive, critical, neutral: Math.max(0, 100 - supportive - critical) })
  }
  return data
}

export function generateVelocityData(days: number = 14): { date: string; value: number; status: 'stable' | 'elevated' | 'spike' }[] {
  return Array.from({ length: days }, (_, i) => {
    const d = new Date(); d.setDate(d.getDate() - (days - 1 - i))
    const value = 0.8 + Math.random() * 2.5
    return { date: d.toISOString().split('T')[0]!, value: Math.round(value * 10) / 10, status: value > 2.5 ? 'spike' as const : value > 1.5 ? 'elevated' as const : 'stable' as const }
  })
}
