'use client'

import { useUser } from '@clerk/nextjs'
import type { Tier } from '@/types'

export function useTier(): { tier: Tier; isLoaded: boolean } {
  const { user, isLoaded } = useUser()

  if (!isLoaded || !user) {
    return { tier: 'free', isLoaded }
  }

  const tier = (user.publicMetadata?.tier as Tier | undefined) ?? 'free'
  return { tier, isLoaded }
}
