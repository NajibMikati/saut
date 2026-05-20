import type { Metadata } from 'next'
import Link from 'next/link'
import { Footer } from '@/components/layout/Footer'

export const metadata: Metadata = {
  title: 'Press — Saut',
  description:
    'Announcements, coverage, and funding news from Saut. Reach press@saut.app for inquiries and our press kit.',
  alternates: { canonical: 'https://www.saut.app/press' },
}

interface PressItem {
  date: string
  tag: 'Funding' | 'Coverage' | 'Partnership' | 'Product'
  title: string
  outlet?: string
  href?: string
  blurb?: string
  featured?: boolean
}

// Add a new entry to the top whenever something is published. Items
// with `featured: true` render as a large card; the rest fall into the
// chronological list below.
const ITEMS: PressItem[] = [
  {
    date: 'May 2026',
    tag: 'Funding',
    title: 'Saut raises $4M seed round to build real-time sentiment infrastructure',
    blurb:
      'The round will be used to expand multi-platform voice ingestion, ship the enterprise dashboard to design partners, and double the engineering team in New York.',
    featured: true,
  },
  {
    date: 'Apr 2026',
    tag: 'Coverage',
    outlet: 'TechCrunch',
    title: 'Saut wants to measure how fast public opinion is moving, not just where it sits',
    blurb:
      'Profile of the platform\u2019s velocity-first approach and its first pilots with civic-research and editorial teams.',
  },
  {
    date: 'Mar 2026',
    tag: 'Partnership',
    title: 'Saut announces partnership with a national civic-research lab',
    blurb:
      'A multi-year partnership to build sentiment monitors around long-horizon policy questions, with open-access summaries for journalists.',
  },
  {
    date: 'Mar 2026',
    tag: 'Coverage',
    outlet: 'Bloomberg',
    title: 'A new generation of opinion infrastructure',
    blurb:
      'Feature on the emerging set of tools rebuilding the polling layer for real-time markets and editorial decisions.',
  },
  {
    date: 'Feb 2026',
    tag: 'Product',
    title: 'Saut Enterprise enters private beta with design partners in government and media',
    blurb:
      'Closed pilot of the enterprise dashboard with five organizations across three continents.',
  },
]

const TAG_COLORS: Record<PressItem['tag'], { bg: string; text: string }> = {
  Funding:     { bg: 'rgba(37,99,235,0.10)',  text: '#2563EB' },
  Coverage:    { bg: 'rgba(107,114,128,0.10)', text: '#4B5563' },
  Partnership: { bg: 'rgba(37,99,235,0.10)',  text: '#2563EB' },
  Product:     { bg: 'rgba(107,114,128,0.10)', text: '#4B5563' },
}

function TagPill({ tag }: { tag: PressItem['tag'] }) {
  const c = TAG_COLORS[tag]
  return (
    <span
      className="inline-flex items-center text-[10px] font-semibold uppercase tracking-[0.08em] px-2 py-[3px] rounded"
      style={{ backgroundColor: c.bg, color: c.text }}
    >
      {tag}
    </span>
  )
}

function FeaturedCard({ item }: { item: PressItem }) {
  return (
    <article className="rounded-[16px] bg-bg-secondary border border-border overflow-hidden">
      <div className="grid lg:grid-cols-[1.1fr_1fr]">
        <div className="relative" style={{ aspectRatio: '16 / 9', minHeight: 220 }}>
          <svg viewBox="0 0 480 270" preserveAspectRatio="xMidYMid slice" className="absolute inset-0 w-full h-full">
            <defs>
              <linearGradient id="press-hero-bg" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="#DBEAFE" />
                <stop offset="100%" stopColor="#EFF6FF" />
              </linearGradient>
              <linearGradient id="press-hero-bg-dk" x1="0" x2="1" y1="0" y2="1">
                <stop offset="0%" stopColor="#0F1B36" />
                <stop offset="100%" stopColor="#0A1124" />
              </linearGradient>
              <linearGradient id="press-hero-fill" x1="0" x2="0" y1="0" y2="1">
                <stop offset="0%" stopColor="#2563EB" stopOpacity="0.32" />
                <stop offset="100%" stopColor="#2563EB" stopOpacity="0" />
              </linearGradient>
            </defs>
            <rect width="480" height="270" fill="url(#press-hero-bg)" className="dark:[fill:url(#press-hero-bg-dk)]" />
            <polygon
              points="20,220 60,210 100,205 140,195 180,175 220,150 260,115 300,85 340,60 380,42 420,30 460,22 460,260 20,260"
              fill="url(#press-hero-fill)"
            />
            <polyline
              points="20,220 60,210 100,205 140,195 180,175 220,150 260,115 300,85 340,60 380,42 420,30 460,22"
              fill="none"
              stroke="#2563EB"
              strokeWidth="2.6"
              strokeLinejoin="round"
              strokeLinecap="round"
            />
            <circle cx="460" cy="22" r="5" fill="#2563EB" />
            <circle cx="460" cy="22" r="12" fill="#2563EB" fillOpacity="0.18" />
            <text x="32" y="252" fontFamily="ui-monospace, SFMono-Regular, Menlo, monospace" fontSize="11" fill="#2563EB" fontWeight="700">$0  →  $4M</text>
          </svg>
        </div>
        <div className="flex flex-col p-7 lg:p-8">
          <div className="flex items-center gap-2 mb-3">
            <TagPill tag={item.tag} />
            <span className="text-[11px] font-mono uppercase tracking-[0.06em] text-text-tertiary">{item.date}</span>
          </div>
          <h2 className="text-text font-semibold leading-snug" style={{ fontSize: 26, letterSpacing: '-0.4px' }}>
            {item.title}
          </h2>
          {item.blurb && (
            <p className="text-text-secondary leading-relaxed mt-3" style={{ fontSize: 15 }}>
              {item.blurb}
            </p>
          )}
          <div className="mt-auto pt-5 flex items-center gap-3">
            <a
              href="mailto:press@saut.app"
              className="inline-flex items-center justify-center rounded-md bg-black dark:bg-white text-white dark:text-black text-[14px] font-semibold px-4 py-2 no-underline hover:opacity-90 transition-opacity"
            >
              Contact press
            </a>
            <a
              href="mailto:press@saut.app?subject=Press%20kit%20request"
              className="inline-flex items-center justify-center rounded-md border border-border text-text text-[14px] font-medium px-4 py-2 no-underline hover:bg-bg-tertiary transition-colors"
            >
              Press kit
            </a>
          </div>
        </div>
      </div>
    </article>
  )
}

function ListRow({ item }: { item: PressItem }) {
  const content = (
    <div className="group flex flex-col sm:flex-row sm:items-baseline gap-2 sm:gap-6 py-5 border-b border-border-subtle">
      <div className="sm:w-[120px] shrink-0 flex items-center gap-2">
        <span className="text-[11px] font-mono uppercase tracking-[0.06em] text-text-tertiary">{item.date}</span>
      </div>
      <div className="flex-1 min-w-0">
        <div className="flex items-center gap-2 mb-1.5">
          <TagPill tag={item.tag} />
          {item.outlet && (
            <span className="text-[11px] font-medium text-text-tertiary">{item.outlet}</span>
          )}
        </div>
        <h3
          className="text-text font-semibold leading-snug group-hover:text-[#2563EB] dark:group-hover:text-blue-400 transition-colors"
          style={{ fontSize: 17, letterSpacing: '-0.2px' }}
        >
          {item.title}
        </h3>
        {item.blurb && (
          <p className="text-text-secondary mt-1.5" style={{ fontSize: 14, lineHeight: '21px' }}>
            {item.blurb}
          </p>
        )}
      </div>
      <span className="hidden sm:inline-flex shrink-0 text-text-faint group-hover:text-text-secondary transition-colors">
        <svg className="w-4 h-4" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth={2}>
          <path strokeLinecap="round" strokeLinejoin="round" d="M8.25 4.5l7.5 7.5-7.5 7.5" />
        </svg>
      </span>
    </div>
  )
  return item.href ? (
    <Link href={item.href} className="block no-underline">
      {content}
    </Link>
  ) : (
    content
  )
}

export default function PressPage() {
  const featured = ITEMS.find((i) => i.featured)
  const rest = ITEMS.filter((i) => !i.featured)
  return (
    <div className="bg-bg min-h-screen flex flex-col">
      <header className="border-b border-border-subtle">
        <div className="mx-auto max-w-[1080px] px-6 py-4 flex items-center justify-between">
          <Link href="/" className="text-[13px] font-medium text-text-tertiary hover:text-text transition-colors no-underline">
            ← Saut
          </Link>
          <Link href="/enterprise" className="text-[13px] font-medium text-text-tertiary hover:text-text transition-colors no-underline">
            Enterprise →
          </Link>
        </div>
      </header>

      <main className="flex-1">
        <div className="mx-auto max-w-[1080px] px-6 pt-16 pb-20">
          <p className="text-[12px] font-mono uppercase tracking-[0.08em] text-text-tertiary">Press</p>
          <h1
            className="text-text mt-3"
            style={{ fontSize: 56, fontWeight: 600, letterSpacing: '-1.2px', lineHeight: 1.05 }}
          >
            Announcements,
            <br />
            in the open.
          </h1>
          <p
            className="text-text-secondary mt-5 max-w-[640px]"
            style={{ fontSize: 18, lineHeight: '28px', letterSpacing: '-0.2px' }}
          >
            Funding, coverage, partnership, and product news from Saut. For interviews, embargoed briefings,
            or the press kit, write to{' '}
            <a href="mailto:press@saut.app" className="text-[#2563EB] dark:text-blue-400 no-underline hover:underline">
              press@saut.app
            </a>
            .
          </p>

          {featured && (
            <div className="mt-12">
              <FeaturedCard item={featured} />
            </div>
          )}

          <section className="mt-16">
            <h2 className="text-[12px] font-mono uppercase tracking-[0.08em] text-text-tertiary mb-2">All dispatches</h2>
            <div>
              {rest.map((item, i) => (
                <ListRow key={i} item={item} />
              ))}
            </div>
          </section>

          <section className="mt-16 rounded-[14px] bg-bg-secondary border border-border px-6 py-6 flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
            <div>
              <p className="text-[13px] font-mono uppercase tracking-[0.06em] text-text-tertiary">Press inquiries</p>
              <p className="text-text mt-1" style={{ fontSize: 16, fontWeight: 600 }}>press@saut.app</p>
            </div>
            <div className="flex items-center gap-2">
              <a
                href="mailto:press@saut.app"
                className="inline-flex items-center justify-center rounded-md bg-black dark:bg-white text-white dark:text-black text-[14px] font-semibold px-4 py-2 no-underline hover:opacity-90 transition-opacity"
              >
                Email us
              </a>
              <a
                href="mailto:press@saut.app?subject=Press%20kit%20request"
                className="inline-flex items-center justify-center rounded-md border border-border text-text text-[14px] font-medium px-4 py-2 no-underline hover:bg-bg-tertiary transition-colors"
              >
                Press kit
              </a>
            </div>
          </section>
        </div>
      </main>

      <Footer />
    </div>
  )
}
