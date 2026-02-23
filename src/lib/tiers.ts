import type { Tier, TierLimits } from '@/types'
import { TIER_HIERARCHY, TIER_LIMITS } from './constants'

export function getTierLimits(tier: Tier): TierLimits {
  return TIER_LIMITS[tier]
}

export function hasAccess(userTier: Tier, requiredTier: Tier): boolean {
  return TIER_HIERARCHY[userTier] >= TIER_HIERARCHY[requiredTier]
}

export function canAccessFeature(
  userTier: Tier,
  feature: keyof TierLimits
): boolean {
  const limits = TIER_LIMITS[userTier]
  const value = limits[feature]
  if (typeof value === 'boolean') return value
  if (typeof value === 'number') return value > 0
  return false
}

export function getUpgradeTarget(currentTier: Tier): Tier | null {
  if (currentTier === 'free') return 'pro'
  if (currentTier === 'pro') return 'enterprise'
  return null
}
