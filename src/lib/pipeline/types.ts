export interface ScrapedPost {
  externalId: string
  platform: string
  authorName: string
  authorHandle: string
  authorAvatar?: string
  content: string
  engagement: number
  externalUrl: string
  postedAt: string
}

export interface Classification {
  pollId: string
  stance: 'Supportive' | 'Critical' | 'Neutral' | 'Divided'
  sentiment: number
  matchedOption: string
  confidence: number
  keywords: string[]
}

export interface PipelineResult {
  workspace: string
  scraped: number
  preFiltered: number
  classified: number
  postFiltered: number
  inserted: number
  skipped: number
  updatedPolls: number
  duration: number
  log: string[]
}
