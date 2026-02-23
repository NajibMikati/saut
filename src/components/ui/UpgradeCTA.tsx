'use client'

import Link from 'next/link'
import { motion } from 'framer-motion'
import type { Tier } from '@/types'
import { cn } from '@/lib/utils'

interface UpgradeCTAProps {
  targetTier: Tier
  className?: string
}

export function UpgradeCTA({ targetTier, className }: UpgradeCTAProps): React.ReactElement {
  const isEnterprise = targetTier === 'enterprise'
  const label = isEnterprise ? 'Contact Sales' : `Upgrade to Pro`
  const href = isEnterprise ? '/enterprise' : '/account'
  const badgeColor = isEnterprise ? 'text-enterprise' : 'text-pro'
  const bgColor = isEnterprise ? 'bg-enterprise/10 hover:bg-enterprise/20' : 'bg-pro/10 hover:bg-pro/20'
  const borderColor = isEnterprise ? 'border-enterprise/30' : 'border-pro/30'

  return (
    <motion.div
      initial={{ opacity: 0, scale: 0.95 }}
      animate={{ opacity: 1, scale: 1 }}
      className={cn(
        'flex flex-col items-center gap-3 rounded-xl border p-6 backdrop-blur-md',
        borderColor,
        'bg-black/40',
        className
      )}
    >
      <div className="flex h-10 w-10 items-center justify-center rounded-full bg-zinc-800">
        <svg
          xmlns="http://www.w3.org/2000/svg"
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth={2}
          strokeLinecap="round"
          strokeLinejoin="round"
          className={cn('h-5 w-5', badgeColor)}
        >
          <rect width="18" height="11" x="3" y="11" rx="2" ry="2" />
          <path d="M7 11V7a5 5 0 0 1 10 0v4" />
        </svg>
      </div>

      <div className="text-center">
        <p className={cn('text-sm font-semibold', badgeColor)}>
          {targetTier === 'enterprise' ? 'Enterprise' : 'Pro'} Feature
        </p>
        <p className="mt-1 text-xs text-zinc-400">
          {isEnterprise
            ? 'Get custom solutions for your team'
            : 'Unlock full analytics for $9/mo'}
        </p>
      </div>

      <Link
        href={href}
        className={cn(
          'rounded-lg border px-4 py-2 text-sm font-medium transition-colors duration-200',
          badgeColor,
          bgColor,
          borderColor
        )}
      >
        {label}
      </Link>
    </motion.div>
  )
}
