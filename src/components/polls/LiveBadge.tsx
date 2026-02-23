'use client'

import { motion } from 'framer-motion'
import { cn } from '@/lib/utils'

interface DynamicBadgeProps {
  className?: string
}

export function DynamicBadge({ className }: DynamicBadgeProps): React.ReactElement {
  return (
    <span className={cn('inline-flex items-center gap-1.5 text-xs font-medium', className)} style={{ color: '#0a0a0a' }}>
      <motion.span
        className="h-2 w-2 rounded-full"
        style={{ backgroundColor: '#3B82F6' }}
        animate={{ opacity: [1, 0.3, 1] }}
        transition={{ duration: 1.5, repeat: Infinity, ease: 'easeInOut' }}
      />
      DYNAMIC
    </span>
  )
}
