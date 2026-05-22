import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MinimalNav } from '@/components/layout/MinimalNav'
import { DISPATCHES } from '../dispatches'
import { BackLink } from './BackLink'

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'

export function generateStaticParams() {
  return DISPATCHES.map((d) => ({ slug: d.slug }))
}

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }): Promise<Metadata> {
  const { slug } = await params
  const item = DISPATCHES.find((d) => d.slug === slug)
  if (!item) return { title: 'Dispatch not found' }
  return {
    title: `${item.title} — Saut`,
    description: item.summary,
    alternates: { canonical: `https://www.saut.app/signal/${slug}` },
  }
}

export default async function SignalArticlePage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params
  const item = DISPATCHES.find((d) => d.slug === slug)
  if (!item) notFound()

  return (
    <div className="bg-bg min-h-screen">
      <MinimalNav />
      <main className="mx-auto max-w-[680px] px-5 pt-14 pb-32">
        <BackLink />

        <div className="flex items-center gap-3 mb-5">
          <span
            className="text-[10px] font-semibold tracking-[0.08em] uppercase px-2 py-[3px] rounded border border-border text-text-secondary"
            style={{ fontFamily: MONO }}
          >
            {item.tag}
          </span>
          <span className="text-[11px] text-text-secondary" style={{ fontFamily: MONO }}>
            {item.date}
          </span>
          <span className="text-[11px] text-text-secondary">·</span>
          <span className="text-[11px] text-text-secondary">{item.readTime}</span>
        </div>

        <h1 className="text-[40px] sm:text-[48px] font-semibold leading-[1.1] tracking-[-0.02em] text-text mb-6">
          {item.title}
        </h1>
        <p className="text-[19px] leading-[1.55] text-text-secondary mb-12">
          {item.summary}
        </p>

        <div className="border-t border-border pt-10 space-y-6">
          {item.body.map((block, i) => {
            if (block.type === 'h2') {
              return (
                <h2 key={i} className="text-[22px] font-semibold text-text mt-10 mb-1 tracking-[-0.01em]">
                  {block.content as string}
                </h2>
              )
            }
            if (block.type === 'h3') {
              return (
                <h3 key={i} className="text-[17px] font-semibold text-text mt-6 mb-1">
                  {block.content as string}
                </h3>
              )
            }
            if (block.type === 'list') {
              return (
                <ul key={i} className="list-disc pl-6 space-y-2 text-[16px] leading-[1.7] text-text-secondary">
                  {(block.content as string[]).map((li, j) => (
                    <li key={j}>{li}</li>
                  ))}
                </ul>
              )
            }
            if (block.type === 'quote') {
              return (
                <blockquote key={i} className="border-l-2 border-accent pl-5 italic text-[17px] leading-[1.7] text-text">
                  {block.content as string}
                </blockquote>
              )
            }
            return (
              <p key={i} className="text-[16px] leading-[1.75] text-text-secondary">
                {block.content as string}
              </p>
            )
          })}
        </div>

        <div className="border-t border-border mt-16 pt-10">
          <div className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-secondary mb-5" style={{ fontFamily: MONO }}>
            More dispatches
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
            {DISPATCHES.filter((d) => d.slug !== item.slug).slice(0, 2).map((d) => (
              <Link key={d.slug} href={`/signal/${d.slug}`} className="group no-underline">
                <div className="text-[11px] text-text-secondary mb-1" style={{ fontFamily: MONO }}>
                  {d.date}
                </div>
                <div className="text-[16px] font-semibold text-text group-hover:text-accent transition-colors">
                  {d.title}
                </div>
              </Link>
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
