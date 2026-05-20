import type { Metadata } from 'next'
import { MinimalNav } from '@/components/layout/MinimalNav'

export const metadata: Metadata = {
  title: 'Press — Saut',
  description: 'Saut press releases, company announcements, and media coverage.',
  alternates: { canonical: 'https://saut.app/press' },
}

const MONO = 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace'

export default function PressPage() {
  return (
    <div className="bg-bg min-h-screen">
      <MinimalNav />
      <main className="mx-auto max-w-[1080px] px-5 pt-14 pb-32">
        <div className="flex items-baseline gap-3 flex-wrap mb-16">
          <h1 className="text-[40px] sm:text-[56px] font-semibold leading-[1.05] tracking-[-0.025em] text-text">
            Press
          </h1>
          <span className="text-[14px] text-text-secondary">Company announcements and coverage</span>
        </div>

        <section className="border-t border-border pt-16">
          <div className="max-w-[520px]">
            <p className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-secondary mb-4" style={{ fontFamily: MONO }}>
              Latest announcements
            </p>
            <h2 className="text-[22px] sm:text-[26px] font-semibold leading-[1.25] tracking-[-0.01em] text-text mb-3">
              No announcements yet.
            </h2>
            <p className="text-[15px] leading-[1.65] text-text-secondary mb-8">
              When Saut has news to share — funding, partnerships, product launches, or other
              announcements — it will be posted here first. Until then, this page stays quiet.
            </p>
            <div className="rounded-[14px] border border-border bg-bg-secondary p-6">
              <div className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-secondary mb-3" style={{ fontFamily: MONO }}>
                Press inquiries
              </div>
              <p className="text-[14px] leading-[1.6] text-text-secondary mb-4">
                For interview requests, product questions, or anything else a reporter needs, reach
                out directly. We respond same-day during NY business hours.
              </p>
              <a
                href="mailto:press@saut.app"
                className="inline-flex items-center gap-2 text-[14px] font-semibold text-text hover:text-accent transition-colors no-underline"
              >
                press@saut.app
                <span aria-hidden>→</span>
              </a>
            </div>
          </div>
        </section>

        <section className="border-t border-border mt-20 pt-10">
          <div className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-secondary mb-5" style={{ fontFamily: MONO }}>
            Press kit
          </div>
          <p className="text-[14px] leading-[1.6] text-text-secondary max-w-[520px]">
            A press kit with logos, brand guidelines, and founder photos is in preparation. Until
            it is published, email <a href="mailto:press@saut.app" className="text-accent">press@saut.app</a> and we will send what you need.
          </p>
        </section>
      </main>
    </div>
  )
}
