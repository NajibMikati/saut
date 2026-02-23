import { NextRequest, NextResponse } from 'next/server'
import { constructWebhookEvent } from '@/lib/stripe'
import { createAdminSupabaseClient } from '@/lib/supabase'
import { clerkClient } from '@clerk/nextjs/server'

export async function POST(req: NextRequest): Promise<NextResponse> {
  const body = await req.text()
  const signature = req.headers.get('stripe-signature')

  if (!signature) {
    return NextResponse.json({ error: 'Missing signature' }, { status: 400 })
  }

  try {
    const event = await constructWebhookEvent(body, signature)
    const supabase = createAdminSupabaseClient()

    switch (event.type) {
      case 'checkout.session.completed': {
        const session = event.data.object
        const clerkUserId = session.metadata?.clerk_user_id
        if (!clerkUserId) break

        const clerk = await clerkClient()
        await clerk.users.updateUserMetadata(clerkUserId, {
          publicMetadata: { tier: 'pro' },
        })

        await supabase
          .from('users')
          .update({ tier: 'pro' })
          .eq('clerk_id', clerkUserId)

        break
      }

      case 'customer.subscription.deleted': {
        const subscription = event.data.object
        const clerkUserId = subscription.metadata?.clerk_user_id
        if (!clerkUserId) break

        const clerk = await clerkClient()
        await clerk.users.updateUserMetadata(clerkUserId, {
          publicMetadata: { tier: 'free' },
        })

        await supabase
          .from('users')
          .update({ tier: 'free' })
          .eq('clerk_id', clerkUserId)

        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook error'
    console.error('Stripe webhook error:', message)
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
