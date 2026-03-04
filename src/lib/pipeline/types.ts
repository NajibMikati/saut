export interface ScrapedPost {
  externalId: string
  platform: string
  authorName: string
  authorHandle: string
  content: string
  engagement: number
  externalUrl: string
  postedAt: string
}

export interface ClassifiedVoice {
  post: ScrapedPost
  pollId: string
  stance: 'Supportive' | 'Critical' | 'Neutral' | 'Divided'
  sentiment: number
  matchedOption: string
  confidence: number
}

export interface PollWithOptions {
  id: string
  topic: string
  category: string | null
  options: { id: string; name: string }[]
  twitterQueries: string[]
  redditQueries: string[]
}

export interface PipelineResult {
  polls: number
  scraped: number
  classified: number
  inserted: number
  skipped: number
  updatedPolls: number
  durationSeconds: number
  perPoll: Record<string, { scraped: number; classified: number; inserted: number }>
}
