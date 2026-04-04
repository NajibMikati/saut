import type { Poll, PollOption, PollResult, PollTrend } from '@/types'

const now = new Date()
const h = (hoursAgo: number): string => new Date(now.getTime() - hoursAgo * 3600_000).toISOString()

function generateTrends(pollId: string, options: { name: string; base: number }[], hours = 24): PollTrend[] {
  const trends: PollTrend[] = []
  for (let i = hours; i >= 0; i--) {
    for (const opt of options) {
      const jitter = (Math.random() - 0.5) * 6
      trends.push({
        poll_id: pollId,
        option_name: opt.name,
        percentage: Math.max(1, Math.min(99, opt.base + jitter * (i / hours))),
        snapshot_at: h(i),
      })
    }
  }
  return trends
}

export const SEED_POLLS: Poll[] = [
  {
    id: 'poll-001',
    topic: "Is Trump's border crackdown going too far?",
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x', 'youtube'],
    languages: ['en'],
    category: 'Politics',
    community_summary: "Public opinion is sharply divided, with strong voices on both sides dominating social media. Critics argue current enforcement measures violate civil liberties and target vulnerable communities, while supporters point to border security data showing reduced crossings. A significant faction pushes for even stricter measures, making this one of the most contentious domestic policy debates online.",
    created_at: h(14),
    updated_at: h(1),
  },
  {
    id: 'poll-002',
    topic: 'Should the US send more military aid to Ukraine?',
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x'],
    languages: ['en'],
    category: 'Politics',
    community_summary: "The debate has intensified as the conflict enters its fourth year. Pro-aid voices cite geopolitical stability and alliance obligations, while opponents across the political spectrum argue for redirecting funds to domestic priorities. Isolationist sentiment has grown notably on Reddit and X, particularly among younger demographics.",
    created_at: h(32),
    updated_at: h(2),
  },
  {
    id: 'poll-003',
    topic: 'Is the US heading into a recession in 2026?',
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x', 'youtube'],
    languages: ['en'],
    category: 'Economics',
    community_summary: "Economic anxiety is running high across social media despite mixed signals from traditional indicators. Job market fears and housing affordability dominate the conversation, with personal anecdotes of financial strain fueling pessimism. Optimists point to strong corporate earnings and low unemployment, but they're increasingly outnumbered in online discourse.",
    created_at: h(20),
    updated_at: h(1),
  },
  {
    id: 'poll-004',
    topic: 'Is AI already replacing too many jobs?',
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x', 'youtube'],
    languages: ['en'],
    category: 'Tech',
    community_summary: "This has become one of the most emotionally charged tech debates online. Workers in creative, customer service, and entry-level roles are sharing stories of displacement, while tech industry voices argue AI is creating entirely new categories of work. The nuance is getting lost in polarized takes, but the concern is real and widespread.",
    created_at: h(16),
    updated_at: h(1),
  },
  {
    id: 'poll-005',
    topic: 'Should social media platforms be regulated like utilities?',
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x'],
    languages: ['en'],
    category: 'Tech',
    community_summary: "A rare area of partial bipartisan agreement online. Both progressive and conservative voices express frustration with platform power, though they disagree sharply on what regulation should look like. The 'only partially' camp is growing as people seek a middle ground between free speech concerns and content moderation demands.",
    created_at: h(26),
    updated_at: h(2),
  },
  {
    id: 'poll-006',
    topic: 'Is LeBron James the GOAT?',
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x', 'youtube'],
    languages: ['en'],
    category: 'Sports',
    community_summary: "The eternal basketball debate continues to generate massive engagement. LeBron's longevity and all-around stats fuel his supporters, while Jordan purists point to the perfect Finals record and cultural impact. The conversation resurfaces with every major LeBron milestone, keeping it perpetually trending in sports communities.",
    created_at: h(10),
    updated_at: h(1),
  },
  {
    id: 'poll-007',
    topic: 'Has cancel culture gone too far?',
    status: 'active',
    is_live: false,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x', 'youtube'],
    languages: ['en'],
    category: 'Culture',
    community_summary: "One of the most polarizing cultural debates online. Those who say it's gone too far cite examples of disproportionate consequences for minor offenses, while defenders argue it's simply accountability long overdue. A growing contingent dismisses the entire concept as a media fabrication, adding a third dimension to an already heated discourse.",
    created_at: h(38),
    updated_at: h(3),
  },
  {
    id: 'poll-008',
    topic: 'Should the US rejoin the Paris Climate Agreement?',
    status: 'active',
    is_live: true,
    created_by: 'system',
    tier_required: 'free',
    sources: ['reddit', 'x'],
    languages: ['en'],
    category: 'Climate',
    community_summary: "Environmental policy discourse has shifted since the US withdrawal. Climate advocates push for immediate reentry, arguing every year of delay has compounding consequences. Skeptics question the agreement's enforcement mechanisms and economic impact. The 'new terms' position has gained traction among moderates who want climate action but on more favorable terms for American industry.",
    created_at: h(22),
    updated_at: h(2),
  },
]

export const SEED_OPTIONS: Record<string, PollOption[]> = {
  'poll-001': [
    { name: 'Yes', percentage: 38, post_count: 12996, delta_24h: 2.4, keywords: ['civil liberties', 'immigration', 'enforcement'], top_posts: [], sentiment_score: 68 },
    { name: 'No', percentage: 35, post_count: 11970, delta_24h: -1.8, keywords: ['border security', 'law and order', 'sovereignty'], top_posts: [], sentiment_score: 72 },
    { name: "It's not far enough", percentage: 27, post_count: 9234, delta_24h: -0.6, keywords: ['stricter', 'deportation', 'national security'], top_posts: [], sentiment_score: 65 },
  ],
  'poll-002': [
    { name: 'Yes', percentage: 44, post_count: 12540, delta_24h: -1.3, keywords: ['NATO', 'alliance', 'democracy'], top_posts: [], sentiment_score: 61 },
    { name: 'No', percentage: 31, post_count: 8835, delta_24h: 2.1, keywords: ['spending', 'domestic priorities', 'deficit'], top_posts: [], sentiment_score: 58 },
    { name: 'We should stay out entirely', percentage: 25, post_count: 7125, delta_24h: -0.8, keywords: ['isolationism', 'no war', 'peace'], top_posts: [], sentiment_score: 54 },
  ],
  'poll-003': [
    { name: 'Yes, definitely', percentage: 33, post_count: 7524, delta_24h: 3.1, keywords: ['layoffs', 'housing', 'inflation'], top_posts: [], sentiment_score: 72 },
    { name: 'Probably', percentage: 42, post_count: 9576, delta_24h: 1.2, keywords: ['slowdown', 'indicators', 'cautious'], top_posts: [], sentiment_score: 65 },
    { name: 'No chance', percentage: 25, post_count: 5700, delta_24h: -4.3, keywords: ['employment', 'earnings', 'growth'], top_posts: [], sentiment_score: 48 },
  ],
  'poll-004': [
    { name: 'Yes', percentage: 41, post_count: 15826, delta_24h: 3.8, keywords: ['automation', 'displacement', 'layoffs'], top_posts: [], sentiment_score: 78 },
    { name: 'Not yet', percentage: 34, post_count: 13124, delta_24h: -1.6, keywords: ['augmentation', 'early days', 'transition'], top_posts: [], sentiment_score: 62 },
    { name: "It's creating more than it's taking", percentage: 25, post_count: 9650, delta_24h: -2.2, keywords: ['new roles', 'productivity', 'opportunity'], top_posts: [], sentiment_score: 55 },
  ],
  'poll-005': [
    { name: 'Yes', percentage: 47, post_count: 8883, delta_24h: 1.5, keywords: ['monopoly', 'public interest', 'accountability'], top_posts: [], sentiment_score: 70 },
    { name: 'No', percentage: 21, post_count: 3969, delta_24h: -2.3, keywords: ['free market', 'innovation', 'overreach'], top_posts: [], sentiment_score: 52 },
    { name: 'Only partially', percentage: 32, post_count: 6048, delta_24h: 0.8, keywords: ['middle ground', 'targeted', 'compromise'], top_posts: [], sentiment_score: 60 },
  ],
  'poll-006': [
    { name: 'Yes', percentage: 39, post_count: 16107, delta_24h: 2.9, keywords: ['longevity', 'all-around', 'stats'], top_posts: [], sentiment_score: 85 },
    { name: 'No', percentage: 23, post_count: 9499, delta_24h: -1.4, keywords: ['overrated', 'rings', 'competition'], top_posts: [], sentiment_score: 60 },
    { name: "It's Michael Jordan", percentage: 38, post_count: 15694, delta_24h: -1.5, keywords: ['6-0', 'clutch', 'cultural impact'], top_posts: [], sentiment_score: 82 },
  ],
  'poll-007': [
    { name: 'Yes', percentage: 52, post_count: 16380, delta_24h: 1.7, keywords: ['overcorrection', 'mob mentality', 'free speech'], top_posts: [], sentiment_score: 74 },
    { name: 'No', percentage: 28, post_count: 8820, delta_24h: -0.9, keywords: ['accountability', 'consequences', 'justice'], top_posts: [], sentiment_score: 62 },
    { name: "It's not real", percentage: 20, post_count: 6300, delta_24h: -0.8, keywords: ['fabricated', 'media narrative', 'distraction'], top_posts: [], sentiment_score: 50 },
  ],
  'poll-008': [
    { name: 'Yes', percentage: 44, post_count: 6908, delta_24h: 1.9, keywords: ['climate crisis', 'cooperation', 'urgency'], top_posts: [], sentiment_score: 68 },
    { name: 'No', percentage: 23, post_count: 3611, delta_24h: -1.1, keywords: ['sovereignty', 'economic cost', 'ineffective'], top_posts: [], sentiment_score: 55 },
    { name: 'Only with new terms', percentage: 33, post_count: 5181, delta_24h: -0.8, keywords: ['renegotiate', 'fairness', 'industry'], top_posts: [], sentiment_score: 60 },
  ],
}

const PLATFORM_BREAKDOWNS: Record<string, Record<string, number>> = {
  'poll-001': { x: 54, reddit: 31, news: 15 },
  'poll-002': { x: 42, reddit: 33, news: 25 },
  'poll-003': { x: 38, reddit: 40, news: 22 },
  'poll-004': { x: 45, reddit: 38, news: 17 },
  'poll-005': { x: 50, reddit: 35, news: 15 },
  'poll-006': { x: 52, reddit: 40, news: 8 },
  'poll-007': { x: 58, reddit: 30, news: 12 },
  'poll-008': { x: 36, reddit: 34, news: 30 },
}

export const SEED_RESULTS: Record<string, PollResult> = Object.fromEntries(
  SEED_POLLS.map((poll) => {
    const options = SEED_OPTIONS[poll.id] ?? []
    const totalPosts = options.reduce((s, o) => s + o.post_count, 0)
    return [
      poll.id,
      {
        poll_id: poll.id,
        options,
        total_posts: totalPosts,
        bot_filter_pct: Math.round(Math.random() * 5 * 10) / 10,
        platform_breakdown: PLATFORM_BREAKDOWNS[poll.id] ?? { x: 40, reddit: 35, news: 25 },
        geo_breakdown: { US: 64, UK: 12, Canada: 8, Australia: 5, Other: 11 },
        language_breakdown: { en: 88, es: 6, fr: 3, de: 3 },
        last_updated: poll.updated_at,
      } satisfies PollResult,
    ]
  })
)

export const SEED_TRENDS: Record<string, PollTrend[]> = Object.fromEntries(
  SEED_POLLS.map((poll) => {
    const options = (SEED_OPTIONS[poll.id] ?? []).map((o) => ({ name: o.name, base: o.percentage }))
    return [poll.id, generateTrends(poll.id, options)]
  })
)

export type SourceCredibility = 'HIGH CREDIBILITY' | 'MODERATE CREDIBILITY' | 'OPINION' | 'BREAKING'

export interface SeedSource {
  name: string
  favicon: string
  headline: string
  url?: string
  timeAgo: string
  publishedAt?: string
  credibility: SourceCredibility
  stance: string
}

export interface SeedVoice {
  name: string
  handle: string
  avatar: string
  quote: string
  platform: 'x' | 'reddit' | 'linkedin' | 'forum' | 'bluesky' | 'tiktok' | 'hackernews' | 'news' | 'telegram'
  side: 'for' | 'against'
  stance?: string
  url?: string
  engagement?: number
  postedAt?: string
}

export const SEED_SOURCES: Record<string, SeedSource[]> = {
  'poll-001': [
    { name: 'Reuters', favicon: 'https://www.google.com/s2/favicons?domain=reuters.com&sz=32', headline: 'Border enforcement operations expand to interior cities', timeAgo: '2h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'Politico', favicon: 'https://www.google.com/s2/favicons?domain=politico.com&sz=32', headline: 'Civil rights groups challenge new enforcement directives', timeAgo: '5h ago', credibility: 'OPINION', stance: 'Yes' },
    { name: 'AP News', favicon: 'https://www.google.com/s2/favicons?domain=apnews.com&sz=32', headline: 'Border crossings drop 40% amid expanded crackdown', timeAgo: '8h ago', credibility: 'HIGH CREDIBILITY', stance: 'No' },
    { name: 'Fox News', favicon: 'https://www.google.com/s2/favicons?domain=foxnews.com&sz=32', headline: 'Border communities report safer conditions under new policy', timeAgo: '4h ago', credibility: 'OPINION', stance: "It's not far enough" },
    { name: 'The Guardian', favicon: 'https://www.google.com/s2/favicons?domain=theguardian.com&sz=32', headline: 'UN raises concerns over US immigration enforcement tactics', timeAgo: '6h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
  ],
  'poll-002': [
    { name: 'BBC', favicon: 'https://www.google.com/s2/favicons?domain=bbc.com&sz=32', headline: 'Ukraine requests additional military support package', timeAgo: '3h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'The Hill', favicon: 'https://www.google.com/s2/favicons?domain=thehill.com&sz=32', headline: 'Bipartisan coalition pushes back on expanded aid', timeAgo: '6h ago', credibility: 'OPINION', stance: 'No' },
    { name: 'CNN', favicon: 'https://www.google.com/s2/favicons?domain=cnn.com&sz=32', headline: 'Pentagon outlines new weapons package for Ukraine', timeAgo: '10h ago', credibility: 'BREAKING', stance: 'Yes' },
    { name: 'Al Jazeera', favicon: 'https://www.google.com/s2/favicons?domain=aljazeera.com&sz=32', headline: 'European allies urge continued Western support for Kyiv', timeAgo: '4h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'Reason', favicon: 'https://www.google.com/s2/favicons?domain=reason.com&sz=32', headline: 'The case for diplomatic solutions over military escalation', timeAgo: '8h ago', credibility: 'OPINION', stance: 'We should stay out entirely' },
  ],
  'poll-003': [
    { name: 'WSJ', favicon: 'https://www.google.com/s2/favicons?domain=wsj.com&sz=32', headline: 'Consumer confidence drops to two-year low', timeAgo: '2h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes, definitely' },
    { name: 'Bloomberg', favicon: 'https://www.google.com/s2/favicons?domain=bloomberg.com&sz=32', headline: 'Economists split on recession probability as signals mix', timeAgo: '5h ago', credibility: 'HIGH CREDIBILITY', stance: 'Probably' },
    { name: 'CNBC', favicon: 'https://www.google.com/s2/favicons?domain=cnbc.com&sz=32', headline: 'Housing market cools sharply in major metro areas', timeAgo: '9h ago', credibility: 'BREAKING', stance: 'Yes, definitely' },
    { name: 'Financial Times', favicon: 'https://www.google.com/s2/favicons?domain=ft.com&sz=32', headline: 'Strong corporate earnings defy recession fears', timeAgo: '3h ago', credibility: 'HIGH CREDIBILITY', stance: 'No chance' },
    { name: 'The Economist', favicon: 'https://www.google.com/s2/favicons?domain=economist.com&sz=32', headline: 'Global economic slowdown threatens US growth outlook', timeAgo: '7h ago', credibility: 'HIGH CREDIBILITY', stance: 'Probably' },
  ],
  'poll-004': [
    { name: 'The Verge', favicon: 'https://www.google.com/s2/favicons?domain=theverge.com&sz=32', headline: 'Major tech firms cut workforce citing AI automation gains', timeAgo: '3h ago', credibility: 'BREAKING', stance: 'Yes' },
    { name: 'MIT Tech Review', favicon: 'https://www.google.com/s2/favicons?domain=technologyreview.com&sz=32', headline: 'Study finds AI creating new job categories faster than eliminating old ones', timeAgo: '8h ago', credibility: 'HIGH CREDIBILITY', stance: "It's creating more than it's taking" },
    { name: 'Wired', favicon: 'https://www.google.com/s2/favicons?domain=wired.com&sz=32', headline: 'The human cost of AI adoption in creative industries', timeAgo: '14h ago', credibility: 'OPINION', stance: 'Yes' },
    { name: 'Ars Technica', favicon: 'https://www.google.com/s2/favicons?domain=arstechnica.com&sz=32', headline: 'AI tools augmenting rather than replacing most knowledge workers', timeAgo: '5h ago', credibility: 'HIGH CREDIBILITY', stance: 'Not yet' },
    { name: 'The Guardian', favicon: 'https://www.google.com/s2/favicons?domain=theguardian.com&sz=32', headline: 'UK union calls for AI regulation after mass layoffs in media', timeAgo: '6h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
  ],
  'poll-005': [
    { name: 'NYT', favicon: 'https://www.google.com/s2/favicons?domain=nytimes.com&sz=32', headline: 'Lawmakers propose treating social media as public utilities', timeAgo: '4h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'TechCrunch', favicon: 'https://www.google.com/s2/favicons?domain=techcrunch.com&sz=32', headline: 'Silicon Valley pushes back against proposed regulation framework', timeAgo: '7h ago', credibility: 'OPINION', stance: 'No' },
    { name: 'Financial Times', favicon: 'https://www.google.com/s2/favicons?domain=ft.com&sz=32', headline: "Europe's platform regulation model gains US advocates", timeAgo: '12h ago', credibility: 'HIGH CREDIBILITY', stance: 'Only partially' },
    { name: 'BBC', favicon: 'https://www.google.com/s2/favicons?domain=bbc.com&sz=32', headline: 'Australia fines social media platforms for harmful content failures', timeAgo: '5h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
  ],
  'poll-006': [
    { name: 'ESPN', favicon: 'https://www.google.com/s2/favicons?domain=espn.com&sz=32', headline: 'LeBron passes another all-time milestone in latest game', timeAgo: '1h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'The Athletic', favicon: 'https://www.google.com/s2/favicons?domain=theathletic.com&sz=32', headline: 'The GOAT debate by the numbers: LeBron vs Jordan breakdown', timeAgo: '6h ago', credibility: 'OPINION', stance: "It's Michael Jordan" },
    { name: 'Bleacher Report', favicon: 'https://www.google.com/s2/favicons?domain=bleacherreport.com&sz=32', headline: 'Former players weigh in on the greatest of all time', timeAgo: '10h ago', credibility: 'OPINION', stance: 'Yes' },
  ],
  'poll-007': [
    { name: 'The Atlantic', favicon: 'https://www.google.com/s2/favicons?domain=theatlantic.com&sz=32', headline: 'The accountability era: where culture stands now', timeAgo: '5h ago', credibility: 'OPINION', stance: 'Yes' },
    { name: 'NPR', favicon: 'https://www.google.com/s2/favicons?domain=npr.org&sz=32', headline: 'Survey finds growing fatigue with public shaming campaigns', timeAgo: '9h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'Vox', favicon: 'https://www.google.com/s2/favicons?domain=vox.com&sz=32', headline: 'Is cancel culture real? It depends on who you ask', timeAgo: '16h ago', credibility: 'OPINION', stance: "It's not real" },
    { name: 'Sky News', favicon: 'https://www.google.com/s2/favicons?domain=news.sky.com&sz=32', headline: 'Public figures push back against online mob justice', timeAgo: '3h ago', credibility: 'OPINION', stance: 'Yes' },
  ],
  'poll-008': [
    { name: 'Reuters', favicon: 'https://www.google.com/s2/favicons?domain=reuters.com&sz=32', headline: 'Global emissions hit new record despite pledges', timeAgo: '3h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'Washington Post', favicon: 'https://www.google.com/s2/favicons?domain=washingtonpost.com&sz=32', headline: 'Bipartisan group explores modified climate agreement terms', timeAgo: '7h ago', credibility: 'OPINION', stance: 'Only with new terms' },
    { name: 'Nature', favicon: 'https://www.google.com/s2/favicons?domain=nature.com&sz=32', headline: 'Climate scientists warn of accelerating tipping points', timeAgo: '12h ago', credibility: 'HIGH CREDIBILITY', stance: 'Yes' },
    { name: 'South China Morning Post', favicon: 'https://www.google.com/s2/favicons?domain=scmp.com&sz=32', headline: 'Asian nations question fairness of Western-designed climate targets', timeAgo: '5h ago', credibility: 'HIGH CREDIBILITY', stance: 'Only with new terms' },
    { name: 'Fox Business', favicon: 'https://www.google.com/s2/favicons?domain=foxbusiness.com&sz=32', headline: 'Industry leaders warn Paris Agreement threatens American jobs', timeAgo: '8h ago', credibility: 'OPINION', stance: 'No' },
  ],
}

export const SEED_VOICES: Record<string, SeedVoice[]> = {
  'poll-001': [
    { name: 'Marcus Webb', handle: '@marcuswebb_dc', avatar: 'https://ui-avatars.com/api/?name=MW&background=111111&color=fff', quote: 'Enforcement without reform is just cruelty with extra steps. These policies are devastating communities with zero long-term strategy.', platform: 'x', side: 'against' },
    { name: 'Sarah Chen', handle: '@sarahchen_law', avatar: 'https://ui-avatars.com/api/?name=SC&background=555555&color=fff', quote: 'The data is clear — border crossings are down significantly. You can debate the methods, but the results speak for themselves.', platform: 'x', side: 'for' },
    { name: 'PolicyWonk42', handle: 'u/PolicyWonk42', avatar: 'https://ui-avatars.com/api/?name=PW&background=FF4500&color=fff', quote: 'Every other developed nation enforces its borders. The framing of this as extreme is absurd when you look at global norms.', platform: 'reddit', side: 'for' },
    { name: 'BorderWatch', handle: 'u/BorderWatch', avatar: 'https://ui-avatars.com/api/?name=BW&background=FF4500&color=fff', quote: 'I live in a border town. The human cost of these raids is something you can not understand from a policy paper.', platform: 'reddit', side: 'against' },
  ],
  'poll-003': [
    { name: 'Macro Analyst', handle: '@macroanalyst', avatar: 'https://ui-avatars.com/api/?name=MA&background=111111&color=fff', quote: 'Every leading indicator is flashing yellow. Consumer spending is down, savings rates are falling — this has recession written all over it.', platform: 'x', side: 'for' },
    { name: 'Econ Optimist', handle: '@econoptimist', avatar: 'https://ui-avatars.com/api/?name=EO&background=555555&color=fff', quote: 'Corporate earnings are strong, unemployment is near historic lows. People have been predicting recession since 2022 and keep being wrong.', platform: 'x', side: 'against' },
    { name: 'EconGrad', handle: 'u/EconGrad', avatar: 'https://ui-avatars.com/api/?name=EG&background=FF4500&color=fff', quote: 'The yield curve inverted months ago. That signal has predicted every recession since 1970. Ignore it at your own risk.', platform: 'reddit', side: 'for' },
    { name: 'BullMarket99', handle: 'u/BullMarket99', avatar: 'https://ui-avatars.com/api/?name=BM&background=FF4500&color=fff', quote: 'This is fear-mongering. The labor market is robust and AI productivity gains are about to hit the real economy. No recession.', platform: 'reddit', side: 'against' },
  ],
  'poll-004': [
    { name: 'Tech Worker', handle: '@techworker_real', avatar: 'https://ui-avatars.com/api/?name=TW&background=111111&color=fff', quote: 'I was a senior copywriter for 12 years. My entire department was replaced by AI tools in one quarter. This is not theoretical.', platform: 'x', side: 'for' },
    { name: 'AI Builder', handle: '@aibuilder', avatar: 'https://ui-avatars.com/api/?name=AB&background=555555&color=fff', quote: 'Every major technology shift creates more jobs than it destroys. The transition is painful but the net effect is positive.', platform: 'x', side: 'against' },
    { name: 'FuturOfWork', handle: 'u/FuturOfWork', avatar: 'https://ui-avatars.com/api/?name=FW&background=FF4500&color=fff', quote: 'The speed of AI displacement is unlike anything we have seen before. Previous tech revolutions took decades — this is happening in months.', platform: 'reddit', side: 'for' },
    { name: 'DataSciPro', handle: 'u/DataSciPro', avatar: 'https://ui-avatars.com/api/?name=DS&background=FF4500&color=fff', quote: 'I work in AI. The tools augment human work, they do not replace it. The panic is way overblown by people who do not use the technology.', platform: 'reddit', side: 'against' },
  ],
  'poll-006': [
    { name: 'Hoops Insider', handle: '@hoopsinsider', avatar: 'https://ui-avatars.com/api/?name=HI&background=111111&color=fff', quote: 'LeBron in year 22 is still putting up All-Star numbers. No athlete in any sport has sustained this level of dominance for this long.', platform: 'x', side: 'for' },
    { name: 'MJ Legacy', handle: '@mjlegacy', avatar: 'https://ui-avatars.com/api/?name=MJ&background=555555&color=fff', quote: '6-0 in the Finals. Never needed a superteam. Changed the entire culture of basketball. Jordan closed the debate decades ago.', platform: 'x', side: 'against' },
    { name: 'NBAAnalytics', handle: 'u/NBAAnalytics', avatar: 'https://ui-avatars.com/api/?name=NA&background=FF4500&color=fff', quote: 'All-time leader in points, top 5 in assists, 20 All-Star selections. The statistical case for LeBron is overwhelming.', platform: 'reddit', side: 'for' },
    { name: 'BasketballNerd', handle: 'u/BasketballNerd', avatar: 'https://ui-avatars.com/api/?name=BN&background=FF4500&color=fff', quote: 'Jordan had the killer instinct LeBron never had. Championships are what matter and MJ never lost when it counted.', platform: 'reddit', side: 'against' },
  ],
  'poll-008': [
    { name: 'Climate Now', handle: '@climatenow', avatar: 'https://ui-avatars.com/api/?name=CN&background=111111&color=fff', quote: 'Every year we stay out of the Paris Agreement is a year of compounding damage. This is not about politics — it is about survival.', platform: 'x', side: 'for' },
    { name: 'Energy Realist', handle: '@energyrealist', avatar: 'https://ui-avatars.com/api/?name=ER&background=555555&color=fff', quote: 'The agreement lets China and India off the hook while American industry pays the price. If we rejoin, it has to be on fair terms.', platform: 'x', side: 'against' },
    { name: 'GreenPolicy', handle: 'u/GreenPolicy', avatar: 'https://ui-avatars.com/api/?name=GP&background=FF4500&color=fff', quote: 'The US produces 14% of global emissions. Being outside the agreement undermines every other country trying to do the right thing.', platform: 'reddit', side: 'for' },
    { name: 'FiscalHawk', handle: 'u/FiscalHawk', avatar: 'https://ui-avatars.com/api/?name=FH&background=FF4500&color=fff', quote: 'Climate policy should be domestic, not dictated by international bodies with no enforcement power. The Paris Agreement is symbolic theater.', platform: 'reddit', side: 'against' },
  ],
}

export function getSeedSources(id: string): SeedSource[] {
  return SEED_SOURCES[id] ?? []
}

export function getSeedVoices(id: string): SeedVoice[] {
  return SEED_VOICES[id] ?? []
}

export function getSeedPoll(id: string): Poll | undefined {
  return SEED_POLLS.find((p) => p.id === id)
}

export function getSeedResult(id: string): PollResult | undefined {
  return SEED_RESULTS[id]
}

export function getSeedTrends(id: string): PollTrend[] {
  return SEED_TRENDS[id] ?? []
}

export function getRelatedPolls(currentId: string, count = 3): Poll[] {
  const current = SEED_POLLS.find((p) => p.id === currentId)
  if (!current) return SEED_POLLS.slice(0, count)

  const sameCategory = SEED_POLLS.filter((p) => p.id !== currentId && p.category === current.category)
  const others = SEED_POLLS.filter((p) => p.id !== currentId && p.category !== current.category)
  return [...sameCategory, ...others].slice(0, count)
}
