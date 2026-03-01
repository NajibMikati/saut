export interface Workspace {
  id: string
  user_id: string
  org_name: string
  domain: WorkspaceDomain
  country: string
  secondary_regions: string[]
  logo_url: string | null
  tier: string
  clerk_org_id: string | null
  created_at: string
}

export type WorkspaceDomain =
  | 'government'
  | 'media'
  | 'finance'
  | 'corporate'
  | 'research'
  | 'ngo'

export const DOMAIN_LABELS: Record<WorkspaceDomain, string> = {
  government: 'Government & Public Sector',
  media: 'Media & News',
  finance: 'Financial Services',
  corporate: 'Corporate & Brand',
  research: 'Research & Academia',
  ngo: 'NGO & Policy',
}

export interface WorkspaceTopic {
  id: string
  workspace_id: string
  topic: string
  is_custom: boolean
  created_at: string
}

export interface Monitor {
  id: string
  workspace_id: string
  title: string
  description: string | null
  platforms: string[]
  regions: string[]
  keywords: string[]
  is_active: boolean
  color: string
  created_at: string
}

export interface MonitorPoll {
  id: string
  monitor_id: string
  poll_id: string
  relevance_score: number | null
  added_at: string
}

export interface Alert {
  id: string
  workspace_id: string
  monitor_id: string
  type: AlertType
  threshold: number | null
  channel: AlertChannel
  webhook_url: string | null
  is_active: boolean
  created_at: string
}

export type AlertType = 'velocity_spike' | 'polarization_shift' | 'sentiment_flip' | 'new_voices'
export type AlertChannel = 'email' | 'webhook' | 'both'

export const ALERT_TYPE_LABELS: Record<AlertType, string> = {
  velocity_spike: 'Velocity Spike',
  polarization_shift: 'Polarization Shift',
  sentiment_flip: 'Sentiment Flip',
  new_voices: 'New Voices',
}

export interface AlertEvent {
  id: string
  alert_id: string
  poll_id: string | null
  triggered_at: string
  data: Record<string, unknown> | null
  delivered: boolean
  status: 'active' | 'resolved' | 'dismissed'
}

export interface WorkspaceMember {
  id: string
  workspace_id: string
  clerk_user_id: string
  role: 'admin' | 'viewer'
  created_at: string
}

export interface OnboardingData {
  orgName: string
  domain: WorkspaceDomain
  country: string
  secondaryRegions: string[]
  topics: string[]
  customTopics: string[]
  monitors: {
    title: string
    platforms: string[]
    regions: string[]
  }[]
  alerts: {
    velocitySpike: boolean
    webhook: boolean
    dailyDigest: boolean
  }
}

export const SUGGESTED_TOPICS: Record<WorkspaceDomain, string[]> = {
  government: [
    'Public trust in government institutions',
    'Digital transformation & e-government',
    'Economic recovery & reform',
    'Infrastructure & public services',
    'Security & defense',
    'Elections & political figures',
    'Diaspora relations',
    'Education & youth',
  ],
  media: [
    'Media trust & credibility',
    'Misinformation & fact-checking',
    'Press freedom',
    'Digital media trends',
    'Audience engagement',
    'Content moderation',
  ],
  finance: [
    'Market sentiment',
    'Banking trust & regulation',
    'Cryptocurrency & digital assets',
    'Inflation & economic outlook',
    'Fintech adoption',
    'Investor confidence',
  ],
  corporate: [
    'Brand perception',
    'Customer satisfaction',
    'Employee sentiment',
    'Product launches',
    'Corporate responsibility',
    'Competitive landscape',
  ],
  research: [
    'Academic freedom',
    'Research funding',
    'Public trust in science',
    'Technology ethics',
    'Climate science',
    'Education policy',
  ],
  ngo: [
    'Humanitarian response',
    'Policy effectiveness',
    'Public engagement',
    'Donor sentiment',
    'Advocacy impact',
    'Community trust',
  ],
}
