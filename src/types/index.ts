export type Tier = 'free' | 'pro' | 'enterprise'

export type PollStatus = 'active' | 'expired' | 'private'

export type Platform = 'reddit' | 'x' | 'linkedin' | 'forums' | 'forum' | 'youtube'

export type PollCategory = 'Politics' | 'Geopolitics' | 'Sports' | 'Tech' | 'Culture' | 'Society' | 'Economics' | 'Economy' | 'Climate' | 'Companies' | 'Governance' | 'Infrastructure' | 'Trending'

export interface Poll {
  id: string
  topic: string
  status: PollStatus
  is_live: boolean
  created_by: string
  tier_required: Tier
  sources: Platform[]
  languages: string[]
  category: PollCategory
  community_summary: string
  image_url?: string
  region?: string
  created_at: string
  updated_at: string
}

export interface PollOption {
  name: string
  percentage: number
  post_count: number
  delta_24h: number
  keywords: string[]
  top_posts: PollPost[]
  sentiment_score: number
}

export interface PollPost {
  platform: Platform
  text: string
  author: string
  engagement: number
  url: string
  language: string
  created_at: string
}

export interface PollResult {
  poll_id: string
  options: PollOption[]
  total_posts: number
  bot_filter_pct: number
  platform_breakdown: Record<string, number>
  geo_breakdown: Record<string, number>
  language_breakdown: Record<string, number>
  last_updated: string
}

export interface PollTrend {
  poll_id: string
  option_name: string
  percentage: number
  snapshot_at: string
}

export interface User {
  id: string
  clerk_id: string
  tier: Tier
  polls_today: number
  created_at: string
}

export interface TierLimits {
  searchesPerDay: number
  trendDays: number
  maxQuotes: number
  watermark: boolean
  export: boolean
  alerts: boolean
  apiAccess: boolean
  sourcePosts: boolean
  keywords: boolean
  sentiment: boolean
  geo: boolean
  embedCode: boolean
  audioBenchmarks: boolean
  privateSources?: boolean
  whiteLabel?: boolean
  dedicatedModels?: boolean
}

export interface ApiResponse<T> {
  data: T
  meta?: {
    page: number
    limit: number
    total: number
  }
  error?: string
}
