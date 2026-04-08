import { NextResponse } from 'next/server'
import { resend } from '@/lib/resend'
import { SalesReplyEmail } from '@/lib/emails/sales-reply'

export async function POST(req: Request) {
  try {
    const { name, email, company, role, message } = await req.json()

    if (!name || !email || !company) {
      return NextResponse.json({ error: 'Missing required fields' }, { status: 400 })
    }

    await Promise.all([
      resend.emails.send({
        from: 'Saut Sales Team <sales@saut.app>',
        to: email,
        replyTo: 'sales@saut.app',
        subject: `Saut Enterprise — Thank you, ${name}`,
        react: SalesReplyEmail({ name, company }),
      }),
      resend.emails.send({
        from: 'Saut Sales Team <sales@saut.app>',
        to: 'najib@saut.app',
        subject: `Enterprise Lead: ${name}, ${role || 'N/A'} at ${company}`,
        text: `ENTERPRISE INQUIRY\n\nName: ${name}\nRole: ${role || 'N/A'}\nCompany: ${company}\nEmail: ${email}\n\nMessage:\n${message || 'No message'}\n\n---\nReply directly to ${email}`,
      }),
    ])

    return NextResponse.json({ ok: true })
  } catch (err) {
    console.error('Enterprise contact error:', err)
    return NextResponse.json({ error: 'Failed to send' }, { status: 500 })
  }
}
