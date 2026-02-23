import { NextRequest, NextResponse } from 'next/server'
import { createAdminSupabaseClient } from '@/lib/supabase'

interface ClerkWebhookPayload {
  type: string
  data: {
    id: string
    public_metadata?: {
      tier?: string
    }
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  try {
    const payload = (await req.json()) as ClerkWebhookPayload
    const supabase = createAdminSupabaseClient()

    switch (payload.type) {
      case 'user.created': {
        await supabase.from('users').insert({
          clerk_id: payload.data.id,
          tier: payload.data.public_metadata?.tier ?? 'free',
          polls_today: 0,
        })
        break
      }

      case 'user.updated': {
        const tier = payload.data.public_metadata?.tier ?? 'free'
        await supabase
          .from('users')
          .update({ tier })
          .eq('clerk_id', payload.data.id)
        break
      }
    }

    return NextResponse.json({ received: true })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Webhook error'
    console.error('Clerk webhook error:', message)
    return NextResponse.json({ error: message }, { status: 400 })
  }
}
