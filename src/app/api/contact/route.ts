import { NextResponse } from 'next/server'
import { resend } from '@/lib/resend'
import { ContactReplyEmail } from '@/lib/emails/contact-reply'

export async function POST(req: Request) {
  try {
    const { name, email, message } = await req.json()

    if (!name || !email || !message) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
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
