import type { Metadata } from 'next'
import { ContactSalesForm } from './client'

export const metadata: Metadata = {
  title: 'Contact Sales — Saut Enterprise',
  description: 'Get in touch with the Saut team to discuss enterprise sentiment intelligence for your organization.',
}

export default function ContactSalesPage() {
  return <ContactSalesForm />
}
