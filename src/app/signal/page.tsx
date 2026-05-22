import type { Metadata } from 'next'
import Link from 'next/link'
import { MinimalNav } from '@/components/layout/MinimalNav'
import { DISPATCHES } from './dispatches'

const SITE_URL = 'https://www.saut.app'
const PAGE_URL = `${SITE_URL}/signal`

export const metadata: Metadata = {
  title: 'The Signal',
  description: 'Latest dispatches from Saut: product updates, research notes, and platform announcements.',
  alternates: { canonical: PAGE_URL },
  openGraph: {
    title: 'The Signal — Saut',
    description: 'Latest dispatches from Saut: product updates, research notes, and platform announcements.',
    url: PAGE_URL,
    siteName: 'Saut',
    type: 'website',
  },
}

const PAGE_JSONLD = {
  '@context': 'https://schema.org',
  '@graph': [
    {
      '@type': 'CollectionPage',
      '@id': `${PAGE_URL}#webpage`,
      url: PAGE_URL,
      name: 'The Signal — Saut',
      description: 'Latest dispatches from Saut: product updates, research notes, and platform announcements.',
      isPartOf: { '@id': `${SITE_URL}/#website` },
      inLanguage: 'en-US',
    },
    {
      '@type': 'BreadcrumbList',
      '@id': `${PAGE_URL}#breadcrumbs`,
      itemListElement: [
        { '@type': 'ListItem', position: 1, name: 'Saut',   item: SITE_URL },
        { '@type': 'ListItem', position: 2, name: 'Signal', item: PAGE_URL },
      ],
    },
  ],
}

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'

export default function SignalIndexPage() {
  return (
    <div className="bg-bg min-h-screen">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(PAGE_JSONLD) }}
      />
      <MinimalNav />
      <main className="mx-auto max-w-[1080px] px-5 pt-14 pb-32">
        <div className="flex items-baseline gap-3 flex-wrap mb-12">
          <h1 className="text-[40px] sm:text-[56px] font-semibold leading-[1.05] tracking-[-0.025em] text-text">
            The Signal
          </h1>
          <span className="text-[14px] text-text-secondary">Latest dispatches from Saut</span>
        </div>

        <div className="border-t border-border pt-10 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-x-8 gap-y-12">
          {DISPATCHES.map((d, i) => (
            <Link
              key={d.slug}
              href={`/signal/${d.slug}`}
              className="group flex flex-col gap-3 no-underline transition-opacity hover:opacity-80"
            >
              <div className="flex items-center gap-2">
                <span
                  className={`text-[10px] font-semibold tracking-[0.08em] uppercase px-2 py-[3px] rounded ${
                    i === 0
                      ? 'bg-text text-bg'
                      : 'border border-border text-text-secondary'
                  }`}
                  style={{ fontFamily: MONO }}
                >
                  {d.tag}
                </span>
                <span
                  className="text-[11px] text-text-secondary"
                  style={{ fontFamily: MONO }}
                >
                  {d.date}
                </span>
              </div>
              <h2
                className="text-[22px] font-semibold leading-[1.2] tracking-[-0.01em] text-text"
              >
                {d.title}
              </h2>
              <p className="text-[14px] leading-[1.55] text-text-secondary">
                {d.summary}
              </p>
              <span className="text-[12px] text-text-secondary" style={{ fontFamily: MONO }}>
                {d.readTime} →
              </span>
            </Link>
          ))}
        </div>
      </main>
    </div>
  )
}
