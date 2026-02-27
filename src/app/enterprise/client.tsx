'use client'

import { useState, useEffect } from 'react'
import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'
import { Footer } from '@/components/layout/Footer'
import { AudienceCycle } from '@/components/enterprise/AudienceCycle'
import { Reveal } from '@/components/enterprise/Reveal'
import { Expandable } from '@/components/enterprise/Expandable'

/* ─── Nav ─────────────────────────────────────────────────── */

function EnterpriseNav() {
  const [scrolled, setScrolled] = useState(false)

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 16)
    window.addEventListener('scroll', onScroll, { passive: true })
    return () => window.removeEventListener('scroll', onScroll)
  }, [])

  return (
    <header
      className="fixed top-0 left-0 right-0 z-50 transition-all duration-300"
      style={{
        backgroundColor: scrolled ? 'rgba(255,255,255,0.82)' : 'transparent',
        backdropFilter: scrolled ? 'blur(12px) saturate(180%)' : 'none',
        WebkitBackdropFilter: scrolled ? 'blur(12px) saturate(180%)' : 'none',
        borderBottom: scrolled ? '1px solid #E4E4E7' : '1px solid transparent',
      }}
    >
      <div className="mx-auto flex h-14 max-w-5xl items-center justify-between px-6">
        <Link href="/" className="shrink-0">
          <Logo variant="full" />
        </Link>
        <nav className="hidden sm:flex items-center gap-8">
          {[
            { label: 'Product', href: '/' },
            { label: 'Enterprise', href: '/enterprise' },
            { label: 'About', href: '/about' },
          ].map((l) => (
            <Link
              key={l.label}
              href={l.href}
              className="text-[13px] font-medium text-[#71717A] hover:text-[#18181B] transition-colors"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <a
          href="#contact"
          className="rounded-full bg-[#18181B] px-4 py-1.5 text-[13px] font-medium text-white transition-opacity hover:opacity-85"
        >
          Request Access
        </a>
      </div>
    </header>
  )
}

/* ─── Section Pill ────────────────────────────────────────── */

function SectionPill({ number, label }: { number: string; label: string }) {
  return (
    <div className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#FAFAFA] px-4 py-1.5 text-sm text-[#71717A] font-mono">
      <span className="font-medium text-[#18181B]">{number}</span>
      <span>{label}</span>
      <span>→</span>
    </div>
  )
}

/* ─── Value Card ──────────────────────────────────────────── */

function ValueCard({ fig, title, description }: { fig: string; title: string; description: string }) {
  return (
    <div className="rounded-2xl border border-[#E4E4E7] bg-white p-8 hover:border-[#D4D4D8] transition-all duration-200 hover:shadow-[0_2px_12px_rgba(0,0,0,0.04)] h-full">
      <p className="text-xs font-mono text-[#A1A1AA] mb-4">{fig}</p>
      <h3 className="text-lg font-semibold text-[#18181B] mb-2">{title}</h3>
      <p className="text-[#71717A] text-[15px] leading-relaxed">{description}</p>
    </div>
  )
}

/* ─── Browser Frame ───────────────────────────────────────── */

function BrowserFrame({ children }: { children: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-[#E4E4E7] overflow-hidden shadow-[0_4px_24px_rgba(0,0,0,0.06)]">
      <div className="bg-[#FAFAFA] border-b border-[#E4E4E7] px-4 py-3 flex items-center gap-2">
        <div className="flex gap-1.5">
          <div className="w-3 h-3 rounded-full bg-[#E4E4E7]" />
          <div className="w-3 h-3 rounded-full bg-[#E4E4E7]" />
          <div className="w-3 h-3 rounded-full bg-[#E4E4E7]" />
        </div>
        <div className="flex-1 mx-8">
          <div className="bg-white rounded-md border border-[#E4E4E7] px-3 py-1 text-xs text-[#A1A1AA] font-mono text-center max-w-[240px] mx-auto">
            saut.app
          </div>
        </div>
      </div>
      <div className="bg-white">{children}</div>
    </div>
  )
}

/* ─── Placeholder Visual ──────────────────────────────────── */

function PlaceholderVisual({ text, link }: { text: string; link?: string }) {
  const inner = (
    <div className="rounded-2xl border-2 border-dashed border-[#E4E4E7] bg-[#FAFAFA]/50 flex items-center justify-center min-h-[300px] md:min-h-[400px]">
      <p className="text-[#A1A1AA] text-sm font-mono">{text}</p>
    </div>
  )
  if (link) return <Link href={link}>{inner}</Link>
  return inner
}

/* ─── Numbered Section ────────────────────────────────────── */

function NumberedSection({
  number,
  label,
  headline,
  description,
  visual,
  subFeatures,
  alt,
}: {
  number: string
  label: string
  headline: string
  description: string
  visual?: React.ReactNode
  subFeatures: { label: string; content: string }[]
  alt?: boolean
}) {
  return (
    <section className="py-28 md:py-40" style={{ backgroundColor: alt ? '#FAFAFA' : '#FFFFFF' }}>
      <div className="max-w-5xl mx-auto px-6">
        <Reveal>
          <h2
            className="font-bold text-[#18181B] max-w-[680px]"
            style={{ fontSize: 'clamp(1.875rem, 4vw, 2.75rem)', letterSpacing: '-0.02em', lineHeight: 1.1, marginBottom: '1.25rem' }}
          >
            {headline}
          </h2>
        </Reveal>
        <Reveal delay={0.08}>
          <p className="text-[#71717A] text-lg leading-[1.7] max-w-2xl mb-6">{description}</p>
        </Reveal>
        <Reveal delay={0.16}>
          <SectionPill number={number} label={label} />
        </Reveal>
        {visual && (
          <Reveal delay={0.24}>
            <div className="mt-12 mb-12">{visual}</div>
          </Reveal>
        )}
        <Reveal delay={visual ? 0.32 : 0.24}>
          <div className="mt-8 border-t border-[#E4E4E7]">
            {subFeatures.map((f) => (
              <Expandable key={f.label} label={f.label}>
                {f.content}
              </Expandable>
            ))}
          </div>
        </Reveal>
      </div>
    </section>
  )
}

/* ─── Page ────────────────────────────────────────────────── */

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-white text-[#18181B]">
      <EnterpriseNav />

      {/* ===== HERO ===== */}
      <section className="pt-32 md:pt-44 pb-20 md:pb-32 bg-white">
        <div className="max-w-5xl mx-auto px-6 text-center">
          <Reveal>
            <div className="inline-flex items-center gap-2 rounded-full border border-[#E4E4E7] bg-[#FAFAFA] px-3 py-1 text-xs font-mono text-[#71717A] mb-8">
              Enterprise Platform
            </div>
          </Reveal>
          <Reveal delay={0.08}>
            <h1
              className="font-bold text-[#18181B]"
              style={{ fontSize: 'clamp(3rem, 7vw, 4.5rem)', letterSpacing: '-0.025em', lineHeight: 1.05 }}
            >
              The sentiment intelligence
              <br className="hidden md:block" />
              {' '}platform for <AudienceCycle />
            </h1>
          </Reveal>
          <Reveal delay={0.16}>
            <p className="mt-6 text-lg md:text-xl text-[#71717A] max-w-2xl mx-auto">
              Measure how fast the world is reacting — not just what it thinks.
            </p>
          </Reveal>
          <Reveal delay={0.24}>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="mailto:enterprise@saut.app?subject=Enterprise Access Request"
                className="inline-flex items-center justify-center rounded-lg bg-[#18181B] text-white px-6 py-3 text-sm font-medium hover:bg-[#27272A] transition-colors"
              >
                Request Enterprise Access
              </a>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg border border-[#E4E4E7] text-[#3F3F46] px-6 py-3 text-sm font-medium hover:bg-[#FAFAFA] transition-colors"
              >
                Explore Live Polls →
              </Link>
            </div>
          </Reveal>
          <Reveal delay={0.4}>
            <div className="mt-16 md:mt-24">
              <BrowserFrame>
                <iframe
                  src="https://saut-byfm.vercel.app/"
                  className="w-full pointer-events-none"
                  style={{ height: 'clamp(400px, 50vw, 600px)' }}
                  title="SAUT Platform"
                  loading="lazy"
                />
              </BrowserFrame>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===== VALUE PROPS ===== */}
      <section className="py-20 md:py-32 bg-[#FAFAFA]">
        <div className="max-w-5xl mx-auto px-6">
          <Reveal>
            <h2
              className="max-w-3xl"
              style={{ fontSize: 'clamp(1.5rem, 3.5vw, 2.5rem)', fontWeight: 700, letterSpacing: '-0.02em', lineHeight: 1.15, marginBottom: '1rem' }}
            >
              <span className="text-[#18181B]">A new category of intelligence infrastructure.</span>{' '}
              <span className="text-[#A1A1AA]">Purpose-built for measuring public reaction at the speed it actually happens.</span>
            </h2>
          </Reveal>
          <div className="grid md:grid-cols-3 gap-5 mt-12">
            <Reveal delay={0.08}>
              <ValueCard fig="FIG 0.1" title="Velocity over volume" description="We measure how fast things are changing, not how big the pile is. A small shift at high speed carries more information than a large number sitting still." />
            </Reveal>
            <Reveal delay={0.16}>
              <ValueCard fig="FIG 0.2" title="Signal over noise" description="More data is not better data. Every feature we ship makes the signal clearer, not louder. Structured intelligence from chaos." />
            </Reveal>
            <Reveal delay={0.24}>
              <ValueCard fig="FIG 0.3" title="Neutral by design" description="Every poll represents multiple positions fairly. Every voice classified by stance, not filtered by opinion. Infrastructure, not editorial." />
            </Reveal>
          </div>
        </div>
      </section>

      {/* ===== 1.0 INGEST ===== */}
      <NumberedSection
        number="1.0"
        label="Ingest"
        headline="Capture the world's reaction as it happens"
        description="Saut continuously monitors social platforms, forums, and global news across multiple regions and languages. It measures engagement acceleration — how quickly discussion is growing, whether it's concentrated or distributed, and whether the pattern is unusual."
        visual={
          <BrowserFrame>
            <iframe src="https://saut-byfm.vercel.app/" className="w-full pointer-events-none" style={{ height: 'clamp(320px, 40vw, 500px)' }} title="SAUT Live Product" loading="lazy" />
          </BrowserFrame>
        }
        subFeatures={[
          { label: '1.1 Multi-platform monitoring', content: 'Continuous ingestion from Reddit, X, global news outlets, and forums. Real-time processing across multiple continents.' },
          { label: '1.2 Stance classification', content: 'Every signal classified by position — bullish, bearish, supportive, critical. Not just counted, but understood.' },
          { label: '1.3 Geographic context', content: 'The same event generates different reactions in different places. That divergence is itself a signal.' },
          { label: '1.4 Language detection', content: 'Multi-language processing across regions. Reaction patterns that cross borders and language barriers.' },
        ]}
        alt={false}
      />

      {/* ===== 2.0 MEASURE ===== */}
      <NumberedSection
        number="2.0"
        label="Measure"
        headline="Track sentiment velocity, not just sentiment"
        description="The rate at which public opinion changes direction and intensity. Not a snapshot — a trajectory. Saut models velocity through time-series analysis, producing trend curves that show how each position gains or loses momentum over hours and days."
        visual={<PlaceholderVisual text="Enterprise velocity dashboard — in development" />}
        subFeatures={[
          { label: '2.1 Velocity curves', content: 'Time-series analysis showing how each position in a debate gains or loses momentum. Driven by real data — nothing synthetic, nothing projected.' },
          { label: '2.2 Polarization detection', content: 'Detect when opinion is splitting, not just shifting. Widening polarization is a distinct and actionable signal.' },
          { label: '2.3 Pattern matching', content: 'Compare current reaction patterns against historical baselines for similar events. Know whether this is normal or anomalous.' },
          { label: '2.4 Prediction market benchmarking', content: 'Surface divergences between crowd opinion and market-implied probabilities for alpha generation.' },
        ]}
        alt={true}
      />

      {/* ===== 3.0 ALERT ===== */}
      <NumberedSection
        number="3.0"
        label="Alert"
        headline="Know before it reaches the front page"
        description="Automatic anomaly detection when reaction patterns deviate from historical baselines. A story generating 200 comments in 10 minutes carries a different signal than 10,000 over a week. Saut is built to tell the difference."
        visual={<PlaceholderVisual text="Enterprise alerting system — in development" />}
        subFeatures={[
          { label: '3.1 Anomaly detection', content: 'Alerts triggered when velocity, polarization, or engagement patterns are statistically unusual relative to historical baselines.' },
          { label: '3.2 Configurable thresholds', content: 'Set sensitivity levels for different event types, regions, and topic areas. Tune the signal to your needs.' },
          { label: '3.3 Real-time delivery', content: 'Alerts via API webhook, email, or dashboard notification. No delay between detection and delivery.' },
        ]}
        alt={false}
      />

      {/* ===== 4.0 UNDERSTAND ===== */}
      <NumberedSection
        number="4.0"
        label="Understand"
        headline="Intelligence shaped for your decisions"
        description="Structured output for the environments where the speed and direction of public reaction matters most."
        subFeatures={[
          { label: '4.1 Newsrooms', content: 'Read the room before you publish. See whether backlash is forming, polarization is widening, or engagement is accelerating at an unusual rate. Give your editors instruments for reading the room at speed.' },
          { label: '4.2 Enterprises', content: 'Detect reputational risk before it trends. Early-warning intelligence around earnings calls, product launches, executive communications, and crisis events. Know that negative sentiment is accelerating faster than usual, in specific markets, before it compounds.' },
          { label: '4.3 Government & policy', content: 'Monitor public confidence in real time. Track sentiment velocity around structural reforms, institutional trust, and policy announcements. Early signals of escalating dissatisfaction without waiting for slow-cycle surveys.' },
          { label: '4.4 Financial institutions', content: 'Surface divergences between crowd opinion and market-implied probabilities. Benchmark sentiment data against prediction markets for alpha generation.' },
        ]}
        alt={true}
      />

      {/* ===== 5.0 INTEGRATE ===== */}
      <NumberedSection
        number="5.0"
        label="Integrate"
        headline="Sentiment velocity as infrastructure"
        description="API access, webhook alerts, and structured data exports. Built to plug into existing institutional workflows."
        visual={<PlaceholderVisual text="API documentation — explore at saut.app/api" link="/api" />}
        subFeatures={[
          { label: '5.1 REST API', content: 'Programmatic access to sentiment velocity data, poll results, and classified signals. Structured JSON responses with timestamps, geographic tags, and stance labels.' },
          { label: '5.2 Webhook alerts', content: 'Push notifications when anomalies are detected or velocity thresholds are crossed. Plug directly into Slack, email, or custom workflows.' },
          { label: '5.3 Structured exports', content: 'Download classified signal data for offline analysis. Every data point timestamped, classified by source and stance, tagged with geographic context.' },
        ]}
        alt={false}
      />

      {/* ===== FINAL CTA ===== */}
      <section id="contact" className="py-28 md:py-40 bg-white text-center">
        <div className="max-w-3xl mx-auto px-6">
          <Reveal>
            <h2
              className="font-bold text-[#18181B]"
              style={{ fontSize: 'clamp(1.875rem, 4vw, 3rem)', letterSpacing: '-0.02em', lineHeight: 1.1 }}
            >
              Built for the speed at which the world now operates.
            </h2>
          </Reveal>
          <Reveal delay={0.1}>
            <div className="mt-10 flex flex-col sm:flex-row gap-4 justify-center">
              <a
                href="mailto:enterprise@saut.app?subject=Enterprise Access Request"
                className="inline-flex items-center justify-center rounded-lg bg-[#18181B] text-white px-6 py-3 text-sm font-medium hover:bg-[#27272A] transition-colors"
              >
                Request Enterprise Access
              </a>
              <Link
                href="/enterprise/contact"
                className="inline-flex items-center justify-center rounded-lg border border-[#E4E4E7] text-[#3F3F46] px-6 py-3 text-sm font-medium hover:bg-[#FAFAFA] transition-colors"
              >
                Contact Sales
              </Link>
              <Link
                href="/"
                className="inline-flex items-center justify-center rounded-lg border border-[#E4E4E7] text-[#3F3F46] px-6 py-3 text-sm font-medium hover:bg-[#FAFAFA] transition-colors"
              >
                Explore Live Polls
              </Link>
            </div>
          </Reveal>
        </div>
      </section>

      {/* ===== FOOTER ===== */}
      <Footer />
    </div>
  )
}
