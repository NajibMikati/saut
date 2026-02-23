'use client'

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface SentimentScoreProps {
  score: number
  className?: string
}

function getScoreLabel(score: number): string {
  if (score >= 80) return 'Very Strong'
  if (score >= 60) return 'Strong'
  if (score >= 40) return 'Moderate'
  if (score >= 20) return 'Mild'
  return 'Weak'
}

function getScoreColor(score: number): string {
  if (score >= 80) return '#ef4444'
  if (score >= 60) return '#f59e0b'
  if (score >= 40) return '#3b82f6'
  if (score >= 20) return '#6b7280'
  return '#4b5563'
}

export function SentimentScore({ score, className }: SentimentScoreProps): React.ReactElement {
  const color = getScoreColor(score)
  const label = getScoreLabel(score)

  return (
    <div className={cn('flex flex-col gap-2', className)}>
      <div className="flex items-center justify-between text-sm">
        <span className="text-muted">Sentiment Intensity</span>
        <span className="font-medium tabular-nums" style={{ color }}>
          {score}/100
        </span>
      </div>
      <div className="h-2 w-full overflow-hidden rounded-full bg-border">
        <motion.div
          className="h-full rounded-full"
          style={{ backgroundColor: color }}
          initial={{ width: 0 }}
          animate={{ width: `${score}%` }}
          transition={{ duration: 0.8, ease: 'easeOut' }}
        />
      </div>
      <span className="text-xs text-muted">{label}</span>
    </div>
  )
}
