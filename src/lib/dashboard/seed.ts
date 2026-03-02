import { createServiceClient } from '@/lib/supabase/server'

let seeded = false

export async function ensureSeedData() {
  if (seeded) return
  const supabase = createServiceClient()

  const { count } = await supabase.from('polls').select('id', { count: 'exact', head: true }).eq('id', 'biometric-id-system-lebanon')
  if (count && count > 0) { seeded = true; return }

  await seedPolls(supabase)
  await seedOptions(supabase)
  await seedVoices(supabase)
  const wsId = await ensureWorkspace(supabase)
  if (wsId) await seedMonitors(supabase, wsId)
  seeded = true
}

type SB = ReturnType<typeof createServiceClient>

async function seedPolls(sb: SB) {
  await sb.from('polls').upsert(POLLS, { onConflict: 'id' })
}

async function seedOptions(sb: SB) {
  await sb.from('poll_options').upsert(OPTIONS, { onConflict: 'poll_id,name' })
}

async function seedVoices(sb: SB) {
  for (const batch of chunk(VOICES, 20)) {
    await sb.from('poll_voices').insert(batch)
  }
}

async function ensureWorkspace(sb: SB): Promise<string | null> {
  const { data: existing } = await sb.from('workspaces').select('id').ilike('org_name', '%MITAI%').limit(1).single()
  if (existing) return existing.id

  const { data: ws } = await sb.from('workspaces').insert({
    user_id: 'clerk-enterprise-user',
    org_name: 'Ministry of Technology & AI (MITAI)',
    domain: 'government',
    country: 'Lebanon',
    secondary_regions: ['Middle East', 'Diaspora'],
    tier: 'enterprise',
  }).select('id').single()
  return ws?.id ?? null
}

async function seedMonitors(sb: SB, wsId: string) {
  const { count } = await sb.from('monitors').select('id', { count: 'exact', head: true }).eq('workspace_id', wsId)
  if (count && count > 0) return

  const monitors = [
    { workspace_id: wsId, title: 'Digital Government & E-Services', description: 'Tracks sentiment on biometric ID rollout, digital land registry, and e-government platforms', platforms: ['reddit', 'x', 'news', 'forums'], regions: ['Lebanon', 'Diaspora'], keywords: ['biometric ID', 'digital ID', 'land registry', 'cadastral', 'e-government'], is_active: true, color: '#22c55e' },
    { workspace_id: wsId, title: 'MITAI Policy & Tech Partnerships', description: 'Monitors opinion on MITAI programs, telecom reform, Code for Lebanon, and accelerator results', platforms: ['x', 'news', 'reddit'], regions: ['Lebanon', 'Middle East'], keywords: ['MITAI', 'Sofrecom', 'Code for Lebanon', 'telecom', 'Ogero', '5G'], is_active: true, color: '#8b5cf6' },
    { workspace_id: wsId, title: 'Institutional Trust & Rule of Law', description: 'Broad monitor for trust in public institutions, judiciary independence, anti-corruption, and accountability', platforms: ['reddit', 'x', 'news', 'forums'], regions: ['Lebanon', 'Diaspora'], keywords: ['trust', 'corruption', 'judiciary', 'Bitar', 'accountability', 'transparency'], is_active: true, color: '#ef4444' },
  ]

  const { data: inserted } = await sb.from('monitors').insert(monitors).select('id, title')
  if (!inserted) return

  const monMap: Record<string, string> = {}
  for (const m of inserted) monMap[m.title] = m.id

  const links = [
    { monitor_id: monMap['Digital Government & E-Services'], poll_id: 'biometric-id-system-lebanon', relevance_score: 1.0 },
    { monitor_id: monMap['Digital Government & E-Services'], poll_id: 'digital-land-registry', relevance_score: 0.9 },
    { monitor_id: monMap['Digital Government & E-Services'], poll_id: 'decentralize-municipal-services', relevance_score: 0.7 },
    { monitor_id: monMap['MITAI Policy & Tech Partnerships'], poll_id: 'telecom-privatization-ogero', relevance_score: 1.0 },
    { monitor_id: monMap['MITAI Policy & Tech Partnerships'], poll_id: 'electricity-reform-progress', relevance_score: 0.8 },
    { monitor_id: monMap['MITAI Policy & Tech Partnerships'], poll_id: 'imf-conditions-financial-reform', relevance_score: 0.7 },
    { monitor_id: monMap['Institutional Trust & Rule of Law'], poll_id: 'trust-institutions-citizen-data', relevance_score: 1.0 },
    { monitor_id: monMap['Institutional Trust & Rule of Law'], poll_id: 'judiciary-independence-parties', relevance_score: 0.95 },
    { monitor_id: monMap['Institutional Trust & Rule of Law'], poll_id: 'decentralize-municipal-services', relevance_score: 0.6 },
  ].filter((l) => l.monitor_id)

  await sb.from('monitor_polls').upsert(links, { onConflict: 'monitor_id,poll_id' })

  const trustMon = monMap['Institutional Trust & Rule of Law']
  const techMon = monMap['MITAI Policy & Tech Partnerships']
  const govMon = monMap['Digital Government & E-Services']

  if (trustMon) await sb.from('alerts').insert([
    { workspace_id: wsId, monitor_id: trustMon, type: 'velocity_spike', threshold: 2.0, channel: 'email', is_active: true },
    { workspace_id: wsId, monitor_id: trustMon, type: 'sentiment_flip', threshold: null, channel: 'both', is_active: true },
  ])
  if (techMon) await sb.from('alerts').insert({ workspace_id: wsId, monitor_id: techMon, type: 'polarization_shift', threshold: 15, channel: 'email', is_active: true })

  await sb.from('enterprise_watchlist').upsert([
    { workspace_id: wsId, poll_id: 'trust-institutions-citizen-data' },
    { workspace_id: wsId, poll_id: 'judiciary-independence-parties' },
    { workspace_id: wsId, poll_id: 'biometric-id-system-lebanon' },
  ], { onConflict: 'workspace_id,poll_id' })
}

function chunk<T>(arr: T[], size: number): T[][] {
  const r: T[][] = []
  for (let i = 0; i < arr.length; i += size) r.push(arr.slice(i, i + size))
  return r
}

// ════════════════════════════════════════════════════════════════
// DATA
// ════════════════════════════════════════════════════════════════

const POLLS = [
  { id: 'biometric-id-system-lebanon', topic: 'Should Lebanon implement a national biometric ID system?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['reddit', 'x', 'news', 'forums'], languages: ['en', 'ar'], category: 'Tech', region: 'Lebanon', community_summary: 'Support for digital ID is cautiously positive (62) but deeply split: 41% want it only with an independent data protection law. Privacy advocates are vocal after voter database incidents. Technical experts praise the architecture but question operational security.' },
  { id: 'trust-institutions-citizen-data', topic: 'Do you trust Lebanese public institutions to safeguard citizen data?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['reddit', 'x', 'news', 'forums'], languages: ['en', 'ar'], category: 'Politics', region: 'Lebanon', community_summary: 'Trust is at a crisis level (28). Only 14% say institutions are improving. 57% express absolute distrust. ERF research confirms trust in government is unambiguously lower in 2024 than in 2013. Diaspora sentiment is even more negative.' },
  { id: 'imf-conditions-financial-reform', topic: 'Should Lebanon accept IMF conditions for financial sector reform?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['reddit', 'x', 'news', 'forums'], languages: ['en', 'ar'], category: 'Economics', region: 'Lebanon', community_summary: 'A slim majority (47%) supports accepting IMF conditions as the only path to unlocking CEDRE funds. PM Salam unveiled a banking draft bill distributing losses between banks and the state. Banking secrecy was lifted April 2025. The $72B financial gap remains the core challenge.' },
  { id: 'electricity-reform-progress', topic: 'Has the government made real progress on electricity reform?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['reddit', 'x', 'news', 'forums'], languages: ['en', 'ar'], category: 'Politics', region: 'Lebanon', community_summary: 'Deep frustration (31). Generator costs ($250/mo for 10 amps) and regional disparities (Tripoli 2h vs Beirut 6-8h) dominate. L\'Orient Today reports the solar boom has slowed — Law 318/2023 on decentralized renewables remains poorly implemented.' },
  { id: 'telecom-privatization-ogero', topic: 'Should the telecom sector (Ogero, MIC1/MIC2) be privatized?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['x', 'news', 'reddit'], languages: ['en', 'ar'], category: 'Tech', region: 'Lebanon', community_summary: 'Majority supports change (52% full privatization, 33% partial). Lebanon pays $7.4/GB vs UAE $0.88. Executive Magazine reports Ogero\'s costs exceed revenue by $180M annually. Remote workers and developers are the loudest voices.' },
  { id: 'judiciary-independence-parties', topic: 'Is the Lebanese judiciary operating independently from political parties?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['reddit', 'x', 'news', 'forums'], languages: ['en', 'ar'], category: 'Politics', region: 'Lebanon', community_summary: 'Extremely negative (19). L\'Orient Today reports Judge Bitar asked to prosecute top officials but investigation postponed indefinitely. Tactical legal maneuvers by accused MPs continue. Hezbollah security chief reportedly threatened Bitar directly.' },
  { id: 'digital-land-registry', topic: 'Should Lebanon create a unified digital land registry?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['reddit', 'x', 'news'], languages: ['en', 'ar'], category: 'Tech', region: 'Lebanon', community_summary: 'Strong support (71). Mount Lebanon registry reopened Jan 2024 after corruption investigations. Business News reports 70,981 real estate transactions in 2025 — a 95% increase — mostly clearing backlogs. Diaspora families with property disputes are especially vocal.' },
  { id: 'decentralize-municipal-services', topic: 'Do you support decentralizing municipal services from Beirut?', status: 'active', is_live: true, created_by: 'system', tier_required: 'enterprise', sources: ['reddit', 'x', 'news', 'forums'], languages: ['en', 'ar'], category: 'Politics', region: 'Lebanon', community_summary: 'Moderately positive (58). 44% want full autonomy, 35% partial. The decentralization bill has been revised 7 times since 2014 but never voted on. Regional frustration (Akkar, Saida, Tripoli) with Beirut-centric services is a consistent theme.' },
]

const OPTIONS = [
  { poll_id: 'biometric-id-system-lebanon', name: 'Yes, essential for modern governance', percentage: 38, post_count: 474, delta_24h: 1.2, keywords: ['biometric', 'digital ID', 'reform', 'modernization'], sentiment_score: 78 },
  { poll_id: 'biometric-id-system-lebanon', name: 'Only with an independent data protection law', percentage: 41, post_count: 511, delta_24h: 0.8, keywords: ['privacy', 'data protection', 'GDPR', 'safeguards'], sentiment_score: 62 },
  { poll_id: 'biometric-id-system-lebanon', name: 'No — the government cannot be trusted with biometric data', percentage: 21, post_count: 262, delta_24h: 1.0, keywords: ['surveillance', 'distrust', 'security risk'], sentiment_score: 22 },
  { poll_id: 'trust-institutions-citizen-data', name: 'Yes, institutions are improving', percentage: 14, post_count: 295, delta_24h: -0.5, keywords: ['reform', 'improvement', 'progress'], sentiment_score: 71 },
  { poll_id: 'trust-institutions-citizen-data', name: 'Only certain agencies — not all', percentage: 29, post_count: 610, delta_24h: -1.2, keywords: ['selective', 'some agencies', 'mixed'], sentiment_score: 48 },
  { poll_id: 'trust-institutions-citizen-data', name: 'Absolutely not', percentage: 57, post_count: 1198, delta_24h: -5.8, keywords: ['distrust', 'corruption', 'broken', 'no confidence'], sentiment_score: 15 },
  { poll_id: 'imf-conditions-financial-reform', name: 'Yes — we need external accountability', percentage: 47, post_count: 889, delta_24h: -0.8, keywords: ['IMF', 'accountability', 'reform', 'CEDRE'], sentiment_score: 68 },
  { poll_id: 'imf-conditions-financial-reform', name: 'Negotiate specific terms, reject blanket conditions', percentage: 31, post_count: 586, delta_24h: 0.3, keywords: ['negotiate', 'selective', 'sovereignty'], sentiment_score: 52 },
  { poll_id: 'imf-conditions-financial-reform', name: 'No — protect national sovereignty', percentage: 22, post_count: 416, delta_24h: -1.2, keywords: ['sovereignty', 'reject', 'independence'], sentiment_score: 28 },
  { poll_id: 'electricity-reform-progress', name: 'Yes, noticeable improvement', percentage: 19, post_count: 649, delta_24h: 0.2, keywords: ['improvement', 'progress', 'solar'], sentiment_score: 74 },
  { poll_id: 'electricity-reform-progress', name: 'Some progress but far from enough', percentage: 34, post_count: 1160, delta_24h: -0.5, keywords: ['partial', 'not enough', 'slow'], sentiment_score: 44 },
  { poll_id: 'electricity-reform-progress', name: 'No — still the same 3 hours of EDL', percentage: 47, post_count: 1603, delta_24h: -1.0, keywords: ['EDL', 'generator', 'no change', 'blackout'], sentiment_score: 14 },
  { poll_id: 'telecom-privatization-ogero', name: 'Yes, full privatization with competition', percentage: 52, post_count: 513, delta_24h: 0.8, keywords: ['privatization', 'competition', '5G'], sentiment_score: 72 },
  { poll_id: 'telecom-privatization-ogero', name: 'Partial privatization with regulatory oversight', percentage: 33, post_count: 326, delta_24h: 0.4, keywords: ['regulation', 'partial', 'oversight'], sentiment_score: 58 },
  { poll_id: 'telecom-privatization-ogero', name: 'No — keep telecommunications public', percentage: 15, post_count: 148, delta_24h: -0.3, keywords: ['public', 'government', 'Ogero'], sentiment_score: 31 },
  { poll_id: 'judiciary-independence-parties', name: 'Yes, more independent now than before', percentage: 8, post_count: 132, delta_24h: 0.1, keywords: ['independent', 'reform', 'progress'], sentiment_score: 68 },
  { poll_id: 'judiciary-independence-parties', name: 'Some judges resist pressure, but it is systemic', percentage: 27, post_count: 447, delta_24h: -1.5, keywords: ['systemic', 'some resistance', 'mixed'], sentiment_score: 42 },
  { poll_id: 'judiciary-independence-parties', name: 'No — fully controlled by political blocs', percentage: 65, post_count: 1075, delta_24h: -3.2, keywords: ['controlled', 'political', 'Bitar', 'explosion'], sentiment_score: 12 },
  { poll_id: 'digital-land-registry', name: 'Yes — essential for reducing property fraud', percentage: 61, post_count: 502, delta_24h: 0.5, keywords: ['fraud', 'property', 'cadastral', 'reform'], sentiment_score: 82 },
  { poll_id: 'digital-land-registry', name: 'Good idea but implementation will be corrupted', percentage: 28, post_count: 230, delta_24h: 0.2, keywords: ['corruption', 'implementation', 'skeptical'], sentiment_score: 44 },
  { poll_id: 'digital-land-registry', name: 'The current system works fine', percentage: 11, post_count: 91, delta_24h: -0.1, keywords: ['status quo', 'no change'], sentiment_score: 29 },
  { poll_id: 'decentralize-municipal-services', name: 'Yes — regions deserve autonomy over local services', percentage: 44, post_count: 508, delta_24h: 0.3, keywords: ['autonomy', 'regions', 'local'], sentiment_score: 72 },
  { poll_id: 'decentralize-municipal-services', name: 'Only for certain services, not all', percentage: 35, post_count: 405, delta_24h: 0.1, keywords: ['selective', 'partial', 'limited'], sentiment_score: 55 },
  { poll_id: 'decentralize-municipal-services', name: 'No — it will deepen sectarian divisions', percentage: 21, post_count: 243, delta_24h: -0.4, keywords: ['sectarian', 'division', 'risk'], sentiment_score: 28 },
]

const VOICES = [
  // ── Biometric ID ──
  { poll_id: 'biometric-id-system-lebanon', platform: 'Reddit', author_name: 'beirut_engineer', author_handle: 'u/beirut_engineer', content: 'I work in cybersecurity and I\'ve reviewed the draft specs for the biometric ID. The architecture is solid — decentralized model similar to India\'s Aadhaar but with better privacy controls. My concern isn\'t the tech, it\'s operational security. Who\'s doing background checks on the people with admin access?', stance: 'Divided', engagement: 423, external_url: null, posted_at: '2026-02-21T14:22:00+02:00' },
  { poll_id: 'biometric-id-system-lebanon', platform: 'Reddit', author_name: 'privacy_first_lb', author_handle: 'u/privacy_first_lb', content: 'The government that still uses Windows XP in most ministries wants to collect our fingerprints and iris scans. The Nufous office in Tripoli still loses paper files and we\'re giving them biometric data? Ma fi thiqeh.', stance: 'Critical', engagement: 891, external_url: null, posted_at: '2026-02-21T11:08:00+02:00' },
  { poll_id: 'biometric-id-system-lebanon', platform: 'X', author_name: 'Nadia Hassan', author_handle: '@NadiaHassanLB', content: 'MITAI\'s biometric ID pilot in Mount Lebanon processed 12,000 residents in 3 weeks with 97.3% accuracy. But digital rights groups flag the data retention policy hasn\'t been published yet.', stance: 'Neutral', engagement: 1340, external_url: null, posted_at: '2026-02-20T16:45:00+02:00' },
  { poll_id: 'biometric-id-system-lebanon', platform: 'X', author_name: 'TechLebanon', author_handle: '@TechLebanon', content: 'The biometric ID isn\'t perfect, but it\'s the only way to fix ghost employees in the public sector, eliminate duplicate voter registrations, and modernize social security. Perfect is the enemy of good.', stance: 'Supportive', engagement: 2103, external_url: null, posted_at: '2026-02-19T09:30:00+02:00' },
  { poll_id: 'biometric-id-system-lebanon', platform: 'News', author_name: 'L\'Orient Today', author_handle: 'L\'Orient Today', content: 'Lebanon\'s proposed biometric ID system draws praise from the World Bank for its technical design, but Amnesty International\'s Beirut office raised concerns about the absence of a comprehensive data protection law. The bill has been stuck in parliamentary committee since November 2025.', stance: 'Neutral', engagement: 5420, external_url: 'https://today.lorientlejour.com/article/1467614/banking-sector-restructure-law-to-be-approved-by-end-of-july-jaber-says.html', posted_at: '2026-02-18T08:00:00+02:00' },
  { poll_id: 'biometric-id-system-lebanon', platform: 'News', author_name: 'Executive Magazine', author_handle: 'Executive Magazine', content: 'The business case for national digital ID: Lebanon loses an estimated $340M annually to identity fraud in banking, insurance, and government benefits. The question isn\'t whether to build it, but whether the political class will allow a system that makes patronage networks transparent.', stance: 'Neutral', engagement: 3200, external_url: 'https://www.executive-magazine.com/economics-policy/interview-with-ziad-hayek-secretary-general-of-the-high-council-of-privatization-and-ppp', posted_at: '2026-02-15T10:15:00+02:00' },
  { poll_id: 'biometric-id-system-lebanon', platform: 'Reddit', author_name: 'aub_cs_grad', author_handle: 'u/aub_cs_grad', content: 'Applied at MITAI for the ID project. They actually have a real technical interview — coding challenges, system design. First time a government job didn\'t start with wasta. They recruited from Google and Amazon\'s Beirut offices.', stance: 'Supportive', engagement: 567, external_url: null, posted_at: '2026-02-13T22:10:00+02:00' },
  { poll_id: 'biometric-id-system-lebanon', platform: 'X', author_name: 'Dr. Maya Khoury', author_handle: '@DrMayaKhoury', content: 'Code for Lebanon graduated 23 engineers. All employed locally. Average salary 3× public sector. Small? Yes. But proof that retention works when programs are designed by engineers who understand the labor market, not bureaucrats.', stance: 'Supportive', engagement: 2900, external_url: null, posted_at: '2026-02-16T14:30:00+02:00' },

  // ── Institutional Trust ──
  { poll_id: 'trust-institutions-citizen-data', platform: 'Reddit', author_name: 'reform_skeptic', author_handle: 'u/reform_skeptic', content: 'I\'ve lived through every "new era" since Taif. Hariri\'s Paris III, the Saudi initiative, CEDRE, now MITAI. The playbook never changes: announce, get international funding, hire French consultants, produce a glossy report, nothing changes on the ground. Bas khalas.', stance: 'Critical', engagement: 1456, external_url: null, posted_at: '2026-02-22T10:15:00+02:00' },
  { poll_id: 'trust-institutions-citizen-data', platform: 'X', author_name: 'Lebanese Diaspora Network', author_handle: '@LebDiaspora', content: '$7.2B in annual remittances. Zero transparency on how it\'s spent. Until there\'s an independent audit of public spending, we\'re redirecting support to local NGOs with published financials.', stance: 'Critical', engagement: 4200, external_url: null, posted_at: '2026-02-21T18:30:00+02:00' },
  { poll_id: 'trust-institutions-citizen-data', platform: 'News', author_name: 'Economic Research Forum', author_handle: 'Economic Research Forum', content: 'Trust in government is unambiguously lower in 2024 compared with 2013 and 2016. Parliament has seen significant decline since 2016. The armed forces remain a resilient and trusted institution, creating an unprecedented divide in institutional trust.', stance: 'Neutral', engagement: 6100, external_url: 'https://theforum.erf.org.eg/2025/01/28/trust-in-lebanons-public-institutions-a-challenge-for-the-new-leadership/', posted_at: '2026-02-19T07:45:00+02:00' },
  { poll_id: 'trust-institutions-citizen-data', platform: 'Reddit', author_name: 'expat_dubai_lb', author_handle: 'u/expat_dubai_lb', content: 'Left after the explosion in 2020. My parents still can\'t access their bank deposits. LCPS reports central bank circulars barely restored 3% of frozen deposits in 2025. The system isn\'t broken — it\'s working exactly as designed for the people at the top.', stance: 'Critical', engagement: 923, external_url: null, posted_at: '2026-02-18T21:00:00+02:00' },
  { poll_id: 'trust-institutions-citizen-data', platform: 'News', author_name: 'Reuters', author_handle: 'Reuters', content: 'Lebanon\'s new central bank governor Karim Souaid outlined that commercial banks must recapitalize, merge, or close. The restructuring prioritizes small depositors, with the central bank working to reschedule public debt and enable banks to raise capital.', stance: 'Neutral', engagement: 8200, external_url: 'https://www.reuters.com/world/middle-east/lebanon-central-bank-must-fight-money-laundering-terrorist-financing-new-2025-04-04/', posted_at: '2026-02-17T12:30:00+02:00' },
  { poll_id: 'trust-institutions-citizen-data', platform: 'News', author_name: 'Reuters', author_handle: 'Reuters', content: 'Riad Salameh, Lebanon\'s former central bank governor who led the institution for three decades, was arrested on fraud, money laundering, and embezzlement charges. The World Bank attributed Lebanon\'s 2019 financial collapse to deliberate orchestration involving widespread corruption.', stance: 'Critical', engagement: 11400, external_url: 'https://www.reuters.com/world/middle-east/who-is-lebanons-riad-salameh-former-cbank-chief-under-arrest-2024-09-03/', posted_at: '2026-02-12T09:00:00+02:00' },
  { poll_id: 'trust-institutions-citizen-data', platform: 'X', author_name: 'Hassan Chamoun', author_handle: '@HassanChamoun', content: 'Spent 4 months getting a building permit through the online portal. 47 visits. 3 offices. 6 stamps. The digital transformation is adding a QR code to the same broken process.', stance: 'Critical', engagement: 3800, external_url: null, posted_at: '2026-02-13T11:00:00+02:00' },

  // ── IMF Reform ──
  { poll_id: 'imf-conditions-financial-reform', platform: 'News', author_name: 'L\'Orient Today', author_handle: 'L\'Orient Today', content: 'Banking sector restructuring law approved by Cabinet on April 12, referred to Parliament. Finance Minister Jaber says law to be approved by end of July. Progress delayed by disagreement over composition of the Higher Banking Authority.', stance: 'Neutral', engagement: 8400, external_url: 'https://today.lorientlejour.com/article/1467614/banking-sector-restructure-law-to-be-approved-by-end-of-july-jaber-says.html', posted_at: '2026-02-20T08:00:00+02:00' },
  { poll_id: 'imf-conditions-financial-reform', platform: 'Reddit', author_name: 'econ_aub', author_handle: 'u/econ_aub', content: 'The IMF conditions are reasonable if you read the LOI. Banking restructuring would wipe out politically-connected shareholders — that\'s why parliament is blocking it. It\'s not about sovereignty, it\'s about protecting the oligarchy\'s deposits.', stance: 'Supportive', engagement: 1123, external_url: null, posted_at: '2026-02-19T13:40:00+02:00' },
  { poll_id: 'imf-conditions-financial-reform', platform: 'News', author_name: 'The National', author_handle: 'The National', content: 'PM Nawaf Salam unveiled a banking draft bill distributing losses from the 2019 crisis between banks and the state. Salam described this as a road map to getting out of the crisis. Banks must recapitalize within 12 months or face liquidation.', stance: 'Neutral', engagement: 6200, external_url: 'https://www.thenationalnews.com/news/mena/2025/12/20/lebanon-drafts-long-awaited-banking-law-to-meet-funding-shortfalls-in-financial-system/', posted_at: '2026-02-16T10:20:00+02:00' },
  { poll_id: 'imf-conditions-financial-reform', platform: 'Reddit', author_name: 'lira_tracker', author_handle: 'u/lira_tracker', content: 'The lira went from 1,500 to 89,000 since the crisis. My savings are worth 2% of what they were. At this point I\'ll accept literally any reform plan that stops the bleeding. IMF, World Bank, aliens — anyone with a plan and a timeline.', stance: 'Supportive', engagement: 2340, external_url: null, posted_at: '2026-02-14T20:15:00+02:00' },
  { poll_id: 'imf-conditions-financial-reform', platform: 'News', author_name: 'LCPS', author_handle: 'LCPS', content: 'Central bank circulars in 2025 returned only a fraction of frozen deposits. Banking secrecy lifted April 24, 2025. The restructuring requires closing an estimated $72B gap between bank liabilities and assets.', stance: 'Neutral', engagement: 2900, external_url: 'https://www.lcps-lebanon.org/en/articles/details/5004/central-bank-circulars-and-deposit-access-in-2025', posted_at: '2026-02-11T14:00:00+02:00' },

  // ── Electricity ──
  { poll_id: 'electricity-reform-progress', platform: 'Reddit', author_name: 'generator_victim', author_handle: 'u/generator_victim', content: 'Generator subscription: $250/month for 10 amps. EDL gives us 4 hours on a good day. I\'m paying $250/month for the privilege of having electricity like a normal country. In 2026.', stance: 'Critical', engagement: 3200, external_url: null, posted_at: '2026-02-22T09:45:00+02:00' },
  { poll_id: 'electricity-reform-progress', platform: 'X', author_name: 'EDL Tracker', author_handle: '@EDLTracker', content: 'EDL supply: Beirut 4h, Tripoli 2h, Akkar 1h. Government allocated $400M to power barges instead of permanent generation. Repeating the same mistakes for the 15th consecutive year.', stance: 'Critical', engagement: 8900, external_url: null, posted_at: '2026-02-21T16:20:00+02:00' },
  { poll_id: 'electricity-reform-progress', platform: 'News', author_name: 'L\'Orient Today', author_handle: 'L\'Orient Today', content: 'Experts weigh in on why Lebanon\'s solar boom is no longer booming. After rapid growth in 2023-2024, installations slowed. Law 318/2023 on decentralized renewable energy remains poorly implemented.', stance: 'Neutral', engagement: 4500, external_url: 'https://today.lorientlejour.com/article/1413635/experts-weigh-in-why-is-lebanons-solar-boom-no-longer-booming.html', posted_at: '2026-02-18T08:30:00+02:00' },
  { poll_id: 'electricity-reform-progress', platform: 'Reddit', author_name: 'solar_convert', author_handle: 'u/solar_convert', content: 'Installed 3kW rooftop solar last year. Cost: $3,800. Generator bill went from $200/mo to $40. ROI in 14 months. The real electricity reform isn\'t coming from the government — it\'s happening on every rooftop in Lebanon.', stance: 'Supportive', engagement: 1890, external_url: null, posted_at: '2026-02-17T11:30:00+02:00' },
  { poll_id: 'electricity-reform-progress', platform: 'Reddit', author_name: 'tripoli_north', author_handle: 'u/tripoli_north', content: 'In the north we get 2 hours of EDL on a good day. Beirut gets 6-8. The regional disparity is criminal. People in Ashrafieh think the crisis is over because THEY got more hours.', stance: 'Critical', engagement: 1560, external_url: null, posted_at: '2026-02-14T19:00:00+02:00' },
  { poll_id: 'electricity-reform-progress', platform: 'Reddit', author_name: 'bekaa_farmer', author_handle: 'u/bekaa_farmer', content: 'Everyone in Beirut talks about digital IDs and AI. I just want running water that doesn\'t have to be trucked in. Fix electricity and water first, then talk to me about blockchains.', stance: 'Critical', engagement: 2340, external_url: null, posted_at: '2026-02-10T08:00:00+02:00' },

  // ── Telecom ──
  { poll_id: 'telecom-privatization-ogero', platform: 'Reddit', author_name: 'dev_remote_lb', author_handle: 'u/dev_remote_lb', content: 'I work remotely for a European company. Internet drops 3-4 times daily. Lost a client during a Zoom call. Fiber is on my street in Hamra but Ogero says "no capacity." Paying first-world prices for dial-up quality.', stance: 'Critical', engagement: 2100, external_url: null, posted_at: '2026-02-21T08:45:00+02:00' },
  { poll_id: 'telecom-privatization-ogero', platform: 'X', author_name: 'Telecom Reform LB', author_handle: '@TelecomReformLB', content: 'Lebanon mobile data: $7.4/GB. UAE: $0.88. Jordan: $1.20. 6× the regional average for worse service. Privatization isn\'t optional — it\'s economic survival for every freelancer and remote worker.', stance: 'Supportive', engagement: 4100, external_url: null, posted_at: '2026-02-19T14:10:00+02:00' },
  { poll_id: 'telecom-privatization-ogero', platform: 'News', author_name: 'Executive Magazine', author_handle: 'Executive Magazine', content: 'Lebanon\'s broadband infrastructure remains among the worst in MENA. Both mobile operators are profitable but prices stay high — no competition in fixed-line. Ogero\'s costs exceed revenue by an estimated $180M annually.', stance: 'Neutral', engagement: 3600, external_url: 'https://www.executive-magazine.com/special-report/the-big-broadband-joke', posted_at: '2026-02-16T09:30:00+02:00' },
  { poll_id: 'telecom-privatization-ogero', platform: 'Reddit', author_name: 'gamer_lb', author_handle: 'u/gamer_lb', content: '40ms ping to EU servers in 2026. My friends in Amman get 8ms. Every developer I know who hasn\'t left is planning to. Remote work is impossible at these speeds.', stance: 'Critical', engagement: 1340, external_url: null, posted_at: '2026-02-15T22:30:00+02:00' },
  { poll_id: 'telecom-privatization-ogero', platform: 'Reddit', author_name: 'techbro_hamra', author_handle: 'u/techbro_hamra', content: 'Applied for a job at MITAI. Real technical interview: coding challenges, system design, behavioral. First time a government role didn\'t start with wasta. Their hiring process is legit.', stance: 'Supportive', engagement: 678, external_url: null, posted_at: '2026-02-13T17:00:00+02:00' },

  // ── Judiciary ──
  { poll_id: 'judiciary-independence-parties', platform: 'Reddit', author_name: 'law_usj', author_handle: 'u/law_usj', content: 'Law student at USJ. The professor openly says the judiciary "serves political interests." This isn\'t conspiracy — it\'s taught in Lebanese law schools. Article 20 guarantees independence. Reality guarantees the opposite.', stance: 'Critical', engagement: 892, external_url: null, posted_at: '2026-02-20T13:20:00+02:00' },
  { poll_id: 'judiciary-independence-parties', platform: 'News', author_name: 'L\'Orient Today', author_handle: 'L\'Orient Today', content: 'Judge Tarek Bitar asked for permission to prosecute top officials in the August 4 explosion. MPs Khalil, Zeaiter, and Machnouk summoned during a window when parliamentary immunity was temporarily lifted.', stance: 'Neutral', engagement: 12400, external_url: 'https://today.lorientlejour.com/article/1267178/port-investigator-tarek-bitar-has-asked-for-permission-to-prosecute-top-officials.html', posted_at: '2026-02-18T07:30:00+02:00' },
  { poll_id: 'judiciary-independence-parties', platform: 'News', author_name: 'L\'Orient Today', author_handle: 'L\'Orient Today', content: 'Appeals court throws out claims against Bitar, allowing port investigation to resume. But tactical legal maneuvers by accused MPs continue — filing lawsuits against judges overseeing dismissal requests.', stance: 'Neutral', engagement: 7200, external_url: 'https://today.lorientlejour.com/article/1276813/appeals-court-throws-out-claim-against-bitar-allowing-port-investigation-to-resume.html', posted_at: '2026-02-15T08:00:00+02:00' },
  { poll_id: 'judiciary-independence-parties', platform: 'Reddit', author_name: 'aug4_family', author_handle: 'u/aug4_family', content: 'My brother was killed at the port. 4 years and $30,000 in legal fees. Investigation blocked 14 times by political immunity claims. When people ask if I trust Lebanese institutions, I don\'t have words anymore.', stance: 'Critical', engagement: 4500, external_url: null, posted_at: '2026-02-13T20:45:00+02:00' },
  { poll_id: 'judiciary-independence-parties', platform: 'News', author_name: 'L\'Orient Today', author_handle: 'L\'Orient Today', content: 'Port blast investigation postponed indefinitely, again. Stalled by judicial paralysis and political resistance. Hezbollah security chief reportedly threatened Bitar: "We will remove you by force."', stance: 'Critical', engagement: 9100, external_url: 'https://today.lorientlejour.com/article/1315752/port-blast-investigation-postponed-indefinitely-again.html', posted_at: '2026-02-10T09:15:00+02:00' },

  // ── Land Registry ──
  { poll_id: 'digital-land-registry', platform: 'Reddit', author_name: 'diaspora_property', author_handle: 'u/diaspora_property', content: 'My family owns land in Keserwan. Grandfather\'s deed is handwritten in Ottoman Turkish from 1903. Cadastral office "lost" the file in 2019. Someone built on our plot. Every diaspora family I know has a similar story.', stance: 'Supportive', engagement: 1890, external_url: null, posted_at: '2026-02-20T19:30:00+02:00' },
  { poll_id: 'digital-land-registry', platform: 'News', author_name: 'This Is Beirut', author_handle: 'This Is Beirut', content: 'Mount Lebanon land registry offices, closed since Oct 2022 following corruption investigations, partially reopened Jan 22, 2024 to process 50,000+ pending formalities. Deed deliveries began through Baabda, Aley, and Chouf.', stance: 'Neutral', engagement: 4100, external_url: 'https://thisisbeirut.com.lb/articles/1246770/mount-lebanon-land-registry-from-total-closing-to-partial-reopening', posted_at: '2026-02-17T08:00:00+02:00' },
  { poll_id: 'digital-land-registry', platform: 'News', author_name: 'Business News Lebanon', author_handle: 'Business News Lebanon', content: 'Real estate transactions nearly doubled in 2025: 70,981 registered — 95% increase from 36,382 in 2024. Values surged 113% to $6.16B. Spike largely reflects clearing administrative backlogs, not genuine market recovery.', stance: 'Neutral', engagement: 5200, external_url: 'https://www.businessnews.com.lb/cms/Story/StoryDetails/12462/Real-estate-transactions-double-in-2025-due-to-backlog.-Numbers-approach-pre-crisis-levels', posted_at: '2026-02-14T10:00:00+02:00' },
  { poll_id: 'digital-land-registry', platform: 'Reddit', author_name: 'real_estate_lb', author_handle: 'u/real_estate_lb', content: 'The digital land registry is the single most important reform. End property fraud, enable mortgage markets, increase tax revenue, protect diaspora property, reduce court backlogs by 30%. The people blocking it profit from the opacity.', stance: 'Supportive', engagement: 1230, external_url: null, posted_at: '2026-02-11T15:45:00+02:00' },

  // ── Decentralization ──
  { poll_id: 'decentralize-municipal-services', platform: 'Reddit', author_name: 'saida_south', author_handle: 'u/saida_south', content: 'Saida municipality can\'t fix a pothole without Interior Ministry approval from Beirut. We collect taxes but 80% goes to the central government. We\'re funding Beirut\'s recovery with our money while our roads crumble.', stance: 'Supportive', engagement: 934, external_url: null, posted_at: '2026-02-22T11:30:00+02:00' },
  { poll_id: 'decentralize-municipal-services', platform: 'X', author_name: 'Municipal Reform LB', author_handle: '@MuniReformLB', content: 'Decentralization isn\'t about weakening the state — it\'s about making it work. Switzerland has 26 cantons and is one of the best-governed on earth. Make power geographic and functional, not sectarian and opaque.', stance: 'Supportive', engagement: 1800, external_url: null, posted_at: '2026-02-19T10:00:00+02:00' },
  { poll_id: 'decentralize-municipal-services', platform: 'Reddit', author_name: 'akkar_north', author_handle: 'u/akkar_north', content: 'I live in a village in Akkar. Nearest government office: 2 hours away. Roads not maintained since 2017. School has no heating. Someone in Beirut who\'s never visited decides our budget. Decentralization is basic dignity.', stance: 'Supportive', engagement: 1670, external_url: null, posted_at: '2026-02-16T08:20:00+02:00' },
]
