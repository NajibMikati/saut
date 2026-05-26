import type { Metadata } from 'next'
import { EnterpriseClient } from './client'

const PAGE_URL = 'https://www.saut.app/enterprise'
const SITE_URL = 'https://www.saut.app'

export const metadata: Metadata = {
  title: 'Enterprise — Sentiment Intelligence for Teams',
  description: 'Purpose-built sentiment intelligence for newsrooms, governments, and enterprises. Track public opinion across X, Reddit, news, and forums in real time.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'Saut Enterprise — Sentiment Intelligence for Teams',
    description: 'Purpose-built sentiment intelligence for newsrooms, governments, and enterprises.',
    url: PAGE_URL,
    siteName: 'Saut',
    images: [{ url: `${SITE_URL}/og-enterprise.png`, width: 2400, height: 1260 }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Saut Enterprise — Sentiment Intelligence for Teams',
    description: 'Purpose-built sentiment intelligence for newsrooms, governments, and enterprises.',
    images: [`${SITE_URL}/og-enterprise.png`],
  },
}

/* Per-page JSON-LD. Cross-references the global WebSite / Organization
   graph emitted by the root layout via @id, plus a BreadcrumbList
   so Google can render the "Saut › Enterprise" rail in SERP. */
const PAGE_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'WebPage',
      '@id': `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: 'Saut Enterprise — Sentiment Intelligence for Teams',
      description: 'Purpose-built sentiment intelligence for newsrooms, governments, and enterprises.',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      about: { '@id': `${SITE_URL}/#organization` },
      inLanguage: 'en-US',
      primaryImageOfPage: {
        '@type': 'ImageObject',
        url: `${SITE_URL}/og-enterprise.png`,
      },
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Saut',       item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Enterprise', item: PAGE_URL },
      ],
    },
    {
      '@type': 'Product',
      '@id': `${PAGE_URL}#product`,
      name: 'Saut Enterprise',
      description: 'Real-time public opinion intelligence platform for organizations. Track sentiment across X, Reddit, news, and forums. AI-powered briefings, alerts, and exports.',
      brand: { '@id': `${SITE_URL}/#organization` },
      audience: {
        '@type': 'BusinessAudience',
        audienceType: 'Newsrooms, governments, research firms, enterprises',
      },
      category: 'Business Intelligence Software',
      url: PAGE_URL,
      image: `${SITE_URL}/og-enterprise.png`,
    },
  ],
}

export default function EnterprisePage() {
  return (
    <div style={{ overflowX: 'clip' }}>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PAGE_JSONLD) }}
      />
      <EnterpriseClient />
    </div>
  )
}
