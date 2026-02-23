'use client'

import { motion } from 'framer-motion'
import type { Poll, PollResult, PollTrend, Tier } from '@/types'
import { POLL_COLORS } from '@/lib/constants'
import { cn, formatDelta, deltaColor, formatNumber } from '@/lib/utils'
import { PieChart } from './PieChart'
import { TrendChart } from './TrendChart'
import { PlatformBreakdown } from './PlatformBreakdown'
import { KeywordChips } from './KeywordChips'
import { ViralPosts } from './ViralPosts'
import { SentimentScore } from './SentimentScore'
import { GeoBreakdown } from './GeoBreakdown'
import { DynamicBadge } from './LiveBadge'
import { TierGate } from '@/components/ui/TierGate'
import { Badge } from '@/components/ui/Badge'

interface PollExpandedProps {
  poll: Poll
  result: PollResult
  trends: PollTrend[]
  userTier: Tier
}

export function PollExpanded({
  poll,
  result,
  trends,
  userTier,
}: PollExpandedProps): React.ReactElement {
  const { options } = result
  const optionNames = options.map((o) => o.name)
  const avgSentiment =
    options.length > 0
      ? Math.round(options.reduce((sum, o) => sum + o.sentiment_score, 0) / options.length)
      : 0

  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="mx-auto max-w-4xl space-y-8 p-4"
    >
      <div className="space-y-2">
        <div className="flex items-center gap-3">
          {poll.is_live && <DynamicBadge />}
          {poll.status === 'private' && <Badge variant="enterprise">PRIVATE</Badge>}
        </div>
        <h1 className="text-2xl font-semibold tracking-tight text-text md:text-3xl">
          {poll.topic}
        </h1>
        <p className="text-sm text-muted">
          {formatNumber(result.total_posts)} posts analyzed · Updated{' '}
          {new Date(result.last_updated).toLocaleString()}
        </p>
      </div>

      <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
        <div className="rounded-2xl bg-card border border-border p-6">
          <h2 className="mb-4 text-sm font-medium text-muted">Results</h2>
          <PieChart options={options} size="full" />
          <div className="mt-6 space-y-3">
            {options.map((o, i) => (
              <div key={o.name} className="flex items-center justify-between">
                <div className="flex items-center gap-2">
                  <div
                    className="h-3 w-3 rounded-full shrink-0"
                    style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }}
                  />
                  <span className="text-sm text-text/80">{o.name}</span>
                </div>
                <div className="flex items-center gap-3 tabular-nums">
                  <span className="text-sm font-medium text-text">{o.percentage}%</span>
                  <span className={cn('text-xs', deltaColor(o.delta_24h))}>
                    {formatDelta(o.delta_24h)}
                  </span>
                  <span className="text-xs text-muted">
                    {formatNumber(o.post_count)} posts
                  </span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="space-y-6">
          <TierGate required="pro" current={userTier}>
            <div className="rounded-2xl bg-card border border-border p-6">
              <h2 className="mb-4 text-sm font-medium text-muted">30-Day Trend</h2>
              <TrendChart trends={trends} optionNames={optionNames} />
            </div>
          </TierGate>

          <TierGate required="pro" current={userTier}>
            <div className="rounded-2xl bg-card border border-border p-6">
              <h2 className="mb-4 text-sm font-medium text-muted">Platform Breakdown</h2>
              <PlatformBreakdown breakdown={result.platform_breakdown} />
            </div>
          </TierGate>
        </div>
      </div>

      <TierGate required="pro" current={userTier}>
        <div className="rounded-2xl bg-card border border-border p-6">
          <h2 className="mb-4 text-sm font-medium text-muted">Keywords</h2>
          <div className="space-y-4">
            {options.map((o) => (
              <div key={o.name}>
                <p className="mb-2 text-sm text-text/80">{o.name}</p>
                <KeywordChips keywords={o.keywords} />
              </div>
            ))}
          </div>
        </div>
      </TierGate>

      <TierGate required="pro" current={userTier}>
        <div className="rounded-2xl bg-card border border-border p-6">
          <h2 className="mb-4 text-sm font-medium text-muted">Top Viral Posts</h2>
          {options.map((o) => (
            <div key={o.name} className="mb-6 last:mb-0">
              <p className="mb-2 text-sm font-medium text-text/80">{o.name}</p>
              <ViralPosts posts={o.top_posts.slice(0, 5)} />
            </div>
          ))}
        </div>
      </TierGate>

      <TierGate required="pro" current={userTier}>
        <div className="rounded-2xl bg-card border border-border p-6">
          <h2 className="mb-4 text-sm font-medium text-muted">Sentiment Intensity</h2>
          <SentimentScore score={avgSentiment} />
        </div>
      </TierGate>

      <TierGate required="pro" current={userTier}>
        <div className="rounded-2xl bg-card border border-border p-6">
          <h2 className="mb-4 text-sm font-medium text-muted">Geographic & Language</h2>
          <GeoBreakdown
            geoData={result.geo_breakdown}
            languageData={result.language_breakdown}
          />
        </div>
      </TierGate>
    </motion.div>
  )
}
