'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import type { Poll, PollOption, PollPost, PollTrend, PollResult, Tier } from '@/types'
import { POLL_COLORS } from '@/lib/constants'
import { cn, formatDelta, deltaColor, formatNumber, computeVoiceScore } from '@/lib/utils'
import { PieChart } from './PieChart'
import { SparklineChart } from './SparklineChart'
import { QuoteCarousel } from './QuoteCarousel'
import { DynamicBadge } from './LiveBadge'
import { KeywordChips } from './KeywordChips'
import { SentimentScore } from './SentimentScore'
import { Badge } from '@/components/ui/badge'

interface PollCardProProps {
  poll: Poll
  options: PollOption[]
  result: PollResult
  trends: PollTrend[]
  quotes: PollPost[]
  userTier: Tier
}

const PLATFORM_LABELS: Record<string, string> = {
  reddit: 'Reddit',
  x: 'X',
  youtube: 'YouTube',
  news: 'News',
}

export function PollCardPro({
  poll,
  options,
  result,
  trends,
  quotes,
}: PollCardProProps): React.ReactElement {
  const avgSentiment =
    options.length > 0
      ? Math.round(options.reduce((sum, o) => sum + o.sentiment_score, 0) / options.length)
      : 0
  const totalVotes = options.reduce((s, o) => s + o.post_count, 0)
  const voiceScore = computeVoiceScore(totalVotes)

  return (
    <motion.div
      whileHover={{ scale: 1.02, boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}
      transition={{ duration: 0.2 }}
    >
      <Link href={`/poll/${poll.id}`} className="block">
        <div className="relative bg-card rounded-2xl border border-border p-5 space-y-4">
          {poll.status === 'active' && (
            <div className="absolute left-0 top-4 bottom-4 w-1 rounded-full" style={{ backgroundColor: '#111111' }} />
          )}

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {poll.is_live && <DynamicBadge />}
              <h3 className="font-semibold text-text tracking-tight line-clamp-2 text-sm">
                {poll.topic}
              </h3>
            </div>
            <Badge variant="secondary">PRO</Badge>
          </div>

          <div className="flex items-center gap-1 text-xs text-muted">
            {poll.sources.map((s) => PLATFORM_LABELS[s]).join(' · ')}
          </div>

          <PieChart options={options} size="compact" />

          <div className="space-y-2">
            {options.map((o, i) => (
              <div key={o.name} className="flex items-center justify-between text-sm">
                <div className="flex items-center gap-2">
                  <div
                    className="h-2.5 w-2.5 rounded-full shrink-0"
                    style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }}
                  />
                  <span className="text-text/80 truncate max-w-[140px]">{o.name}</span>
                </div>
                <div className="flex items-center gap-2 tabular-nums">
                  <span className="font-medium text-text">{o.percentage}%</span>
                  <span className={cn('text-xs', deltaColor(o.delta_24h))}>
                    {formatDelta(o.delta_24h)}
                  </span>
                </div>
              </div>
            ))}
          </div>

          {trends.length > 0 && (
            <div>
              <p className="mb-1 text-xs text-muted">30d trend</p>
              <SparklineChart trends={trends} />
            </div>
          )}

          <div className="flex items-center gap-3 text-xs text-muted">
            {Object.entries(result.platform_breakdown).map(([p, pct]) => (
              <span key={p}>
                {PLATFORM_LABELS[p]} {pct.toFixed(0)}%
              </span>
            ))}
          </div>

          <KeywordChips
            keywords={options.flatMap((o) => o.keywords).slice(0, 8)}
          />

          <SentimentScore score={avgSentiment} />

          {quotes.length > 0 && <QuoteCarousel posts={quotes} />}

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted tabular-nums">
                {formatNumber(result.total_posts)} posts
              </span>
              <span className="text-[11px] tabular-nums" style={{ color: '#6B7280' }} title="Based on social mentions in the last 24h">
                VS {voiceScore}
              </span>
            </div>
            <div className="flex items-center gap-2">
              <button
                className="text-xs text-muted hover:text-text transition-colors"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
              >
                Export
              </button>
              <button
                className="text-xs text-muted hover:text-text transition-colors"
                onClick={(e) => {
                  e.preventDefault()
                  e.stopPropagation()
                }}
              >
                Share
              </button>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
