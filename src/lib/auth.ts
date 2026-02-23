import { auth, currentUser } from '@clerk/nextjs/server'
import type { Tier } from '@/types'

export async function getUser() {
  return currentUser()
}

export async function getUserId(): Promise<string | null> {
  const { userId } = await auth()
  return userId
}

export async function getTier(): Promise<Tier> {
  const user = await currentUser()
  if (!user) return 'free'
  const tier = user.publicMetadata?.tier as Tier | undefined
  return tier ?? 'free'
}

export function isFree(tier: Tier): boolean {
  return tier === 'free'
}

export function isPro(tier: Tier): boolean {
  return tier === 'pro' || tier === 'enterprise'
}

export function isEnterprise(tier: Tier): boolean {
  return tier === 'enterprise'
}
