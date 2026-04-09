import { NextRequest, NextResponse } from 'next/server'
import { resend } from '@/lib/resend'
import { ContactReplyEmail } from '@/lib/emails/contact-reply'
import { rateLimit, rateLimitResponse, getIPFromRequest } from '@/lib/rate-limit'

export async function POST(req: NextRequest) {
  const ip = getIPFromRequest(req)
  const { success } = rateLimit(`contact:${ip}`, { maxRequests: 3, windowMs: 3600_000 })
  if (!success) return rateLimitResponse()

  try {
    const { name, email, message } = await req.json()

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    if (typeof name !== 'string' || name.length > 200 ||
        typeof email !== 'string' || email.length > 200 ||
        typeof message !== 'string' || message.length > 5000) {
      return NextResponse.json({ error: 'Invalid input' }, { status: 400 })
    }

    await Promise.all([
      resend.emails.send({
        from: 'Saut <hello@saut.app>',
        to: email,
        replyTo: 'hello@saut.app',
        subject: 'Thanks for reaching out — Saut',
        react: ContactReplyEmail({ name }),
      }),
      resend.emails.send({
        from: 'Saut <hello@saut.app>',
        to: 'najib@saut.app',
        subject: `New inquiry from ${name}`,
        text: `Name: ${name}\nEmail: ${email}\n\nMessage:\n${message}`,
      }),
    ])

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Contact form error:', err)
    return NextResponse.json({ error: 'Failed to send' }, { status: 500 })
  }
}
