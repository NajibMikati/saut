'use client'

/**
 * Analytics gate. Wraps Vercel Analytics + Speed Insights so neither
 * fires until the user accepts the cookie banner. This is the piece
 * that makes the consent banner actually compliant — without it the
 * banner is theater.
 *
 * The `'unset'` state intentionally renders nothing. Some teams choose
 * to default to "fire until declined" (a more permissive model called
 * "implied consent") but GDPR/ePrivacy in the EU + the UK ICO require
 * explicit opt-in for non-essential cookies. So: no choice = no fire.
 *
 * If you later want to use a strictly-essential mode for declined
 * users (i.e. anonymous, no IP, no cookies) Vercel Analytics now
 * supports `mode="strict"` — easy upgrade when the product is more
 * mature.
 */

import { Analytics } from '@vercel/analytics/next'
import { SpeedInsights } from '@vercel/speed-insights/next'
import { useConsent } from './CookieConsent'

export function GatedAnalytics() {
  const consent = useConsent()
  if (consent !== 'accepted') return null
  return (
    <>
      <Analytics />
      <SpeedInsights />
    </>
  )
}
