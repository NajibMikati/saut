import { getPollDetail } from '@/lib/dashboard/queries'
import { PollDetailClient } from './poll-detail-client'
import { redirect } from 'next/navigation'

export const dynamic = 'force-dynamic'

export default async function PollDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const data = await getPollDetail(id)
  if (!data.poll) redirect('/dashboard/polls')

  return (
    <PollDetailClient
      poll={{
        id: data.poll.id,
        topic: data.poll.topic,
        category: data.poll.category ?? 'Politics',
        region: data.poll.region ?? 'Lebanon',
        status: data.poll.status ?? 'active',
        totalVoices: data.poll.total_voices ?? data.voices.length,
        createdAt: data.poll.created_at,
      }}
      options={data.options.map((o: any) => ({
        id: o.id,
        name: o.name,
        percentage: o.percentage,
        postCount: o.post_count,
        delta24h: o.delta_24h,
        sentimentScore: o.sentiment_score,
        keywords: o.keywords ?? [],
      }))}
      voices={data.voices.map((v: any) => ({
        id: v.id,
        platform: v.platform,
        author: v.author,
        text: v.text,
        stance: v.stance,
        engagement: v.engagement,
        url: v.url,
        time: v.time,
      }))}
      trends={data.trends}
      sources={data.sources.map((s: any) => ({
        id: s.id,
        name: s.source_name,
        headline: s.headline,
        url: s.url,
        stance: s.stance,
        credibility: s.credibility,
        publishedAt: s.published_at,
      }))}
    />
  )
}
