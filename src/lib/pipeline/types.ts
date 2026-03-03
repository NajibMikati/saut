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

export interface Classification {
  pollId: string
  stance: 'Supportive' | 'Critical' | 'Neutral' | 'Divided'
  sentiment: number
  matchedOption: string
  confidence: number
  keywords: string[]
}

export interface PollInfo {
  id: string
  topic: string
  options: { name: string }[]
}
