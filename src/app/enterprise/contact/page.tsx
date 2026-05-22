import type { Metadata } from 'next'
import { ContactSalesForm } from './client'

const SITE_URL = 'https://www.saut.app'
const PAGE_URL = `${SITE_URL}/enterprise/contact`

export const metadata: Metadata = {
  title: 'Contact Sales — Enterprise',
  description: 'Get in touch with the Saut team to discuss enterprise sentiment intelligence for your organization.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Contact Sales — Saut Enterprise',
    description: 'Get in touch with the Saut team to discuss enterprise sentiment intelligence for your organization.',
    url: PAGE_URL,
    siteName: 'Saut',
    type: 'website',
  },
}

const PAGE_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'ContactPage',
      '@id': `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: 'Contact Sales — Saut Enterprise',
      description: 'Get in touch with the Saut team to discuss enterprise sentiment intelligence for your organization.',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#organization` },
      inLanguage: 'en-US',
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Saut',       item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Enterprise', item: `${SITE_URL}/enterprise` },
        { '@type': 'ListItem', position: 3, name: 'Contact',    item: PAGE_URL },
      ],
    },
  ],
}

export default function ContactSalesPage() {
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PAGE_JSONLD) }}
      />
      <ContactSalesForm />
    </>
  )
}
