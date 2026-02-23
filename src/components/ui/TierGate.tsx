'use client'

import type { Tier } from '@/types'
import { TIER_HIERARCHY } from '@/lib/constants'
import { UpgradeCTA } from './UpgradeCTA'

interface TierGateProps {
  required: Tier
  current: Tier
  children: React.ReactNode
  fallback?: React.ReactNode
}

export function TierGate({ required, current, children, fallback }: TierGateProps): React.ReactElement {
  const hasAccess = TIER_HIERARCHY[current] >= TIER_HIERARCHY[required]

  if (hasAccess) {
    return <>{children}</>
  }

  if (fallback) {
    return <>{fallback}</>
  }

  return (
    <div className="relative">
      <div className="blur-sm opacity-50 pointer-events-none select-none" aria-hidden="true">
        {children}
      </div>
      <div className="absolute inset-0 flex items-center justify-center">
        <UpgradeCTA targetTier={required} />
      </div>
    </div>
  )
}
