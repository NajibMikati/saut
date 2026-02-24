import type { Tier, TierLimits } from '@/types'

export const TIER = {
  FREE: 'free',
  PRO: 'pro',
  ENTERPRISE: 'enterprise',
} as const

export const TIER_HIERARCHY: Record<Tier, number> = {
  free: 0,
  pro: 1,
  enterprise: 2,
} as const

export const POLL_COLORS = [
  '#111111',
  '#555555',
  '#999999',
  '#CCCCCC',
] as const

export const TIER_LIMITS: Record<Tier, TierLimits> = {
  free: {
    searchesPerDay: 10,
    trendDays: 3,
    maxQuotes: 1,
    watermark: true,
    export: false,
    alerts: false,
    apiAccess: false,
    sourcePosts: false,
    keywords: false,
    sentiment: false,
    geo: false,
    embedCode: false,
    audioBenchmarks: false,
  },
  pro: {
    searchesPerDay: Infinity,
    trendDays: 30,
    maxQuotes: 5,
    watermark: false,
    export: true,
    alerts: true,
    apiAccess: true,
    sourcePosts: true,
    keywords: true,
    sentiment: true,
    geo: true,
    embedCode: true,
    audioBenchmarks: true,
  },
  enterprise: {
    searchesPerDay: Infinity,
    trendDays: 365,
    maxQuotes: Infinity,
    watermark: false,
    export: true,
    alerts: true,
    apiAccess: true,
    sourcePosts: true,
    keywords: true,
    sentiment: true,
    geo: true,
    embedCode: true,
    audioBenchmarks: true,
    privateSources: true,
    whiteLabel: true,
    dedicatedModels: true,
  },
} as const

export const PLANS = {
  free: { name: 'Free', priceId: null, price: 0 },
  pro: { name: 'Pro', priceId: process.env.STRIPE_PRO_PRICE_ID ?? '', price: 9 },
  enterprise: { name: 'Enterprise', priceId: null, price: null },
} as const
