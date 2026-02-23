'use client'

import { motion } from 'framer-motion'
import Link from 'next/link'
import type { Poll, PollOption } from '@/types'
import { POLL_COLORS } from '@/lib/constants'
import { cn, formatDelta, deltaColor, formatNumber, computeVoiceScore, getDebateTemp } from '@/lib/utils'
import { Badge } from '@/components/ui/Badge'

interface PollCardProps {
  poll: Poll
  options: PollOption[]
}

export function PollCard({ poll, options }: PollCardProps): React.ReactElement {
  const totalVotes = options.reduce((s, o) => s + o.post_count, 0)
  const top2 = options.slice(0, 2)
  const leading = options[0]
  const overallDelta = leading ? leading.delta_24h : 0
  const voiceScore = computeVoiceScore(totalVotes)
  const debateTemp = getDebateTemp(options)

  return (
    <motion.div
      whileHover={{ scale: 1.015, boxShadow: '0 12px 32px rgba(0,0,0,0.08)' }}
      transition={{ duration: 0.2 }}
    >
      <Link href={`/poll/${poll.id}`} className="block">
        <div className="bg-card rounded-2xl border border-border p-5 space-y-4 h-full">
          {/* Category + Dynamic + Debate Temp */}
          <div className="flex items-center gap-2">
            <Badge variant="accent">{poll.category}</Badge>
            {poll.is_live && (
              <span className="flex items-center gap-1 text-xs font-medium" style={{ color: '#0a0a0a' }}>
                <motion.span
                  className="h-1.5 w-1.5 rounded-full"
                  style={{ backgroundColor: '#3B82F6' }}
                  animate={{ opacity: [1, 0.3, 1] }}
                  transition={{ duration: 1.5, repeat: Infinity }}
                />
                DYNAMIC
              </span>
            )}
            {debateTemp && (
              <span className="text-[11px] font-medium" style={{ color: debateTemp.color }}>
                {debateTemp.label}
              </span>
            )}
          </div>

          {/* Question */}
          <h3 className="font-semibold text-text tracking-tight leading-snug text-[15px] line-clamp-2">
            {poll.topic}
          </h3>

          {/* Top 2 options with horizontal bars */}
          <div className="space-y-3">
            {top2.map((opt, i) => (
              <div key={opt.name} className="space-y-1">
                <div className="flex items-center justify-between text-sm">
                  <span className="text-text/80 font-medium truncate max-w-[200px]">{opt.name}</span>
                  <span className="font-semibold text-text tabular-nums">{opt.percentage}%</span>
                </div>
                <div className="h-2 w-full overflow-hidden rounded-full bg-border/60">
                  <motion.div
                    className="h-full rounded-full"
                    style={{ backgroundColor: POLL_COLORS[i % POLL_COLORS.length] }}
                    initial={{ width: 0 }}
                    animate={{ width: `${opt.percentage}%` }}
                    transition={{ duration: 0.6, ease: 'easeOut', delay: i * 0.1 }}
                  />
                </div>
              </div>
            ))}
          </div>

          {/* Footer: votes + voice score + trending */}
          <div className="flex items-center justify-between pt-1">
            <div className="flex items-center gap-2">
              <span className="text-xs text-muted tabular-nums">
                {formatNumber(totalVotes)} votes
              </span>
              <span
                className="text-[11px] tabular-nums cursor-default"
                style={{ color: '#6B7280' }}
                title="Based on social mentions in the last 24h"
              >
                VS {voiceScore}
              </span>
            </div>
            <span className={cn('text-xs font-medium tabular-nums', deltaColor(overallDelta))}>
              {formatDelta(overallDelta)}
            </span>
          </div>
        </div>
      </Link>
    </motion.div>
  )
}
