'use client'

import type { Tier } from '@/types'
import { TIER_LIMITS, PLANS } from '@/lib/constants'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'

interface AccountClientProps {
  tier: Tier
}

export function AccountClient({ tier }: AccountClientProps): React.ReactElement {
  const limits = TIER_LIMITS[tier]
  const plan = PLANS[tier]

  return (
    <div className="min-h-screen bg-bg">
      <div className="mx-auto max-w-2xl px-4 py-16 space-y-8">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-text">Account</h1>
          <p className="mt-1 text-sm text-muted">Manage your subscription and usage</p>
        </div>

        <div className="rounded-2xl bg-card border border-border p-6 space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-medium text-text/80">Current Plan</h2>
            <Badge variant={tier === 'pro' ? 'secondary' : tier === 'enterprise' ? 'default' : 'outline'}>
              {plan.name}
            </Badge>
          </div>
          {plan.price !== null && (
            <p className="text-3xl font-semibold text-text tabular-nums">
              ${plan.price}<span className="text-sm font-normal text-muted">/mo</span>
            </p>
          )}
          {tier === 'free' && (
            <Button variant="default" className="w-full">Upgrade to Pro — $9/mo</Button>
          )}
          {tier === 'pro' && (
            <Button variant="secondary" className="w-full">Manage Subscription</Button>
          )}
        </div>

        <div className="rounded-2xl bg-card border border-border p-6">
          <h2 className="mb-4 text-sm font-medium text-text/80">Feature Access</h2>
          <div className="space-y-3">
            {(Object.entries(limits) as [string, boolean | number][]).map(([key, value]) => (
              <div key={key} className="flex items-center justify-between text-sm">
                <span className="text-muted">{key}</span>
                <span className={value ? 'text-support' : 'text-muted/60'}>
                  {typeof value === 'boolean'
                    ? value ? '✓' : '✗'
                    : value === Infinity ? '∞' : value}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  )
}
