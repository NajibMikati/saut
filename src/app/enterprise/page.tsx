import type { Metadata } from 'next'
import { EnterpriseClient } from './client'

export const metadata: Metadata = {
  title: 'Saut Enterprise — Sentiment Intelligence for Teams',
  description: 'Purpose-built for newsrooms, governments, and enterprises.',
  openGraph: {
    title: 'Saut Enterprise — Sentiment Intelligence for Teams',
    description: 'Purpose-built for newsrooms, governments, and enterprises.',
    url: 'https://saut.app/enterprise',
    siteName: 'Saut',
    images: [{ url: 'https://saut.app/og-enterprise.png', width: 1200, height: 630 }],
    type: 'website',
  },
  twitter: {
    card: 'summary_large_image',
    title: 'Saut Enterprise — Sentiment Intelligence for Teams',
    description: 'Purpose-built for newsrooms, governments, and enterprises.',
    images: ['https://saut.app/og-enterprise.png'],
  },
}

export default function EnterprisePage() {
  return (
    <div style={{ overflowX: 'clip' }}>
      <EnterpriseClient />
    </div>
  )
}
