'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import type { Poll, PollOption, PollResult, PollTrend, Tier } from '@/types'
import { POLL_COLORS } from '@/lib/constants'
import { cn, formatDelta, deltaColor, formatNumber } from '@/lib/utils'
import { PieChart } from './PieChart'
import { SparklineChart } from './SparklineChart'
import { DynamicBadge } from './LiveBadge'
import { KeywordChips } from './KeywordChips'
import { SentimentScore } from './SentimentScore'
import { Badge } from '@/components/ui/Badge'

interface PollCardEnterpriseProps {
  poll: Poll
  options: PollOption[]
  result: PollResult
  trends: PollTrend[]
  userTier: Tier
  brandColor?: string
}

export function PollCardEnterprise({
  poll,
  options,
  result,
  trends,
  brandColor,
}: PollCardEnterpriseProps): React.ReactElement {
  const avgSentiment =
    options.length > 0
      ? Math.round(options.reduce((sum, o) => sum + o.sentiment_score, 0) / options.length)
      : 0

  return (
    <motion.div
      whileHover={{ scale: 1.02, boxShadow: '0 20px 40px rgba(0,0,0,0.3)' }}
      transition={{ duration: 0.2 }}
    >
      <Link href={`/poll/${poll.id}`} className="block">
        <div className="relative bg-card rounded-2xl border border-border p-5 space-y-4">
          {poll.status === 'active' && (
            <div
              className="absolute left-0 top-4 bottom-4 w-1 rounded-full"
              style={{ backgroundColor: brandColor ?? '#8b5cf6' }}
            />
          )}

          <div className="flex items-start justify-between gap-3">
            <div className="flex items-center gap-2 min-w-0">
              {poll.is_live && <DynamicBadge />}
              {poll.status === 'private' && <Badge variant="enterprise">PRIVATE</Badge>}
              <h3 className="font-semibold text-text tracking-tight line-clamp-2 text-sm">
                {poll.topic}
              </h3>
            </div>
            <Badge variant="enterprise">ENTERPRISE</Badge>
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

          {trends.length > 0 && <SparklineChart trends={trends} />}

          <KeywordChips keywords={options.flatMap((o) => o.keywords).slice(0, 8)} />

          <SentimentScore score={avgSentiment} />

          <div className="flex items-center justify-between pt-2 border-t border-border">
            <span className="text-xs text-muted tabular-nums">
              {formatNumber(result.total_posts)} posts
            </span>
            <div className="flex items-center gap-2 text-xs">
              <button
                className="text-muted hover:text-text transition-colors"
                onClick={(e) => { e.preventDefault(); e.stopPropagation() }}
              >
                PDF Report
              </button>
              <button
                className="text-muted hover:text-text transition-colors"
                onClick={(e) => { e.preventDefault(); e.stopPropagation() }}
              >
                Export
              </button>
            </div>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
