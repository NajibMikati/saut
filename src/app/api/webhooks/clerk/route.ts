import { NextRequest, NextResponse } from 'next/server'
import { Webhook } from 'svix'
import { createAdminSupabaseClient } from '@/lib/supabase'
import { resend } from '@/lib/resend'
import { WelcomeEmail } from '@/lib/emails/welcome'

interface ClerkWebhookPayload {
  type: string
  data: {
    id: string
    first_name?: string | null
    last_name?: string | null
    email_addresses?: { email_address: string; id: string }[]
    primary_email_address_id?: string
    public_metadata?: {
      tier?: string
    }
  }
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = process.env.CLERK_WEBHOOK_SECRET
  if (!secret) {
    console.error('CLERK_WEBHOOK_SECRET is not set')
    return NextResponse.json({ error: 'Server misconfigured' }, { status: 500 })
  }

  const headerPayload = {
    'svix-id': req.headers.get('svix-id') ?? '',
    'svix-timestamp': req.headers.get('svix-timestamp') ?? '',
    'svix-signature': req.headers.get('svix-signature') ?? '',
  }

  const body = await req.text()

  let payload: ClerkWebhookPayload
  try {
    const wh = new Webhook(secret)
    payload = wh.verify(body, headerPayload) as ClerkWebhookPayload
  } catch (err) {
    console.error('Clerk webhook verification failed:', err)
    return NextResponse.json({ error: 'Invalid signature' }, { status: 401 })
  }

  try {
    const supabase = createAdminSupabaseClient()

    switch (payload.type) {
      case 'user.created': {
        await supabase.from('users').insert({
          clerk_id: payload.data.id,
          tier: payload.data.public_metadata?.tier ?? 'free',
          polls_today: 0,
        })

        const primaryEmail = payload.data.email_addresses?.find(
          e => e.id === payload.data.primary_email_address_id
        )?.email_address ?? payload.data.email_addresses?.[0]?.email_address
        const name = payload.data.first_name || 'there'

        if (primaryEmail) {
          await resend.emails.send({
            from: 'Najib from Saut <najib@saut.app>',
            to: primaryEmail,
            replyTo: 'najib@saut.app',
            subject: 'Welcome to Saut',
            react: WelcomeEmail({ name }),
          }).catch(err => console.error('Welcome email failed:', err))
        }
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
