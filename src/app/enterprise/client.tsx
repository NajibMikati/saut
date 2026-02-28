'use client'

import { useRef, useState, useCallback, useEffect } from 'react'
import { motion, useScroll, useTransform, useInView, AnimatePresence } from 'framer-motion'
import Link from 'next/link'
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { Logo } from '@/components/layout/Logo'

const FONT = "Inter, -apple-system, BlinkMacSystemFont, 'Segoe UI', sans-serif"
const MONO = "'SF Mono', 'Fira Code', 'Fira Mono', Menlo, monospace"
const ease = [0.25, 0.1, 0.25, 1] as const

/* ─── Tech Specs Data ─── */
interface TechSpec {
  number: string
  title: string
  overview: string
  details?: { label: string; value: string }[]
  visual?: 'chart' | 'feed' | 'board' | 'pipeline' | 'dashboard'
}

const TECH_SPECS: Record<string, TechSpec> = {
  '1.1': {
    number: '1.1',
    title: 'SAUT Agent',
    overview: 'An autonomous AI agent that monitors social channels, ingests trending conversations, and auto-generates sentiment polls with source attribution.',
    details: [
      { label: 'Channels', value: 'Reddit, X, YouTube, News RSS' },
      { label: 'Auto-triage', value: 'Routes polls by region, topic, and urgency' },
      { label: 'Scheduling', value: 'Configurable cron intervals per workspace' },
    ],
    visual: 'pipeline',
  },
  '1.2': {
    number: '1.2',
    title: 'Triage',
    overview: 'Incoming poll requests and social signals are automatically scored, categorized, and routed to the correct workspace queue.',
    details: [
      { label: 'Scoring', value: 'Engagement velocity + source diversity' },
      { label: 'Routing', value: 'Region-based and topic-based rules' },
    ],
  },
  '1.3': {
    number: '1.3',
    title: 'Source Requests',
    overview: 'Surface and track external source requests from partner organizations — media outlets, government agencies, and research institutions can request sentiment coverage on specific topics.',
  },
  '1.4': {
    number: '1.4',
    title: 'SAUT Asks',
    overview: 'Allow stakeholders to submit sentiment questions directly. Requests are parsed, validated, and queued for automated poll creation.',
  },
  '2.1': {
    number: '2.1',
    title: 'Projects',
    overview: 'Organize sentiment campaigns into projects. Each project groups related polls, tracks progress, and provides rollup analytics for a focused topic or event.',
  },
  '2.2': {
    number: '2.2',
    title: 'Documents',
    overview: 'Collaborative documents for planning sentiment campaigns, writing analysis briefs, and sharing methodology notes with your team.',
  },
  '2.3': {
    number: '2.3',
    title: 'Initiatives',
    overview: 'High-level strategic objectives that span multiple projects. Track long-term sentiment coverage goals across regions, topics, or client mandates.',
  },
  '2.4': {
    number: '2.4',
    title: 'Visual Planning',
    overview: 'Timeline and board views for planning poll schedules, coordinating coverage windows, and visualizing sentiment campaigns across your workspace.',
    visual: 'board',
  },
  '3.1': {
    number: '3.1',
    title: 'Issues',
    overview: 'Track every task in the sentiment pipeline — from source ingestion failures to poll quality reviews. Assign, prioritize, and close with full audit trails.',
  },
  '3.2': {
    number: '3.2',
    title: 'Agents',
    overview: 'Deploy AI agents that handle end-to-end poll operations: source collection, voice extraction, sentiment scoring, and trend detection — all autonomously.',
  },
  '3.3': {
    number: '3.3',
    title: 'SAUT MCP',
    overview: 'The SAUT Model Context Protocol server exposes your workspace data to AI coding tools, enabling agents to create polls, query sentiment, and manage campaigns programmatically.',
  },
  '3.4': {
    number: '3.4',
    title: 'Pipeline Automations',
    overview: 'Automate the data pipeline with configurable triggers: auto-publish polls when quality thresholds are met, notify teams on sentiment spikes, and sync results to external dashboards.',
  },
  '3.5': {
    number: '3.5',
    title: 'Cycles',
    overview: 'Time-boxed iteration cycles for your sentiment operations team. Plan coverage sprints, track throughput, and review cycle-over-cycle improvement.',
  },
  '5.1': {
    number: '5.1',
    title: 'Pulse',
    overview: 'A centralized feed of project and campaign updates that provides visibility into ongoing sentiment work across a workspace, with full updates available in-app and summarized delivery via notifications.',
    details: [
      { label: 'Feed', value: 'Central feed of project and campaign updates, including For Me, Recent, Popular, and custom feeds' },
      { label: 'Digest', value: 'Daily or weekly AI summary delivered to your inbox' },
      { label: 'Pulse Audio', value: 'Text-to-speech playback of summarized Pulse updates' },
    ],
    visual: 'feed',
  },
  '5.2': {
    number: '5.2',
    title: 'Insights',
    overview: 'Real-time analytics across SAUT sentiment data, allowing teams to analyze opinion patterns, response velocity, and regional breakdowns.',
    details: [
      { label: 'Measures', value: 'Poll count, response velocity, sentiment drift, engagement score' },
      { label: 'Dimensions', value: 'Region, topic, source, time range' },
    ],
    visual: 'chart',
  },
  '5.3': {
    number: '5.3',
    title: 'Dashboards',
    overview: 'Customizable dashboards that aggregate sentiment metrics, poll performance, and campaign health into visual overviews for your team and stakeholders.',
    visual: 'dashboard',
  },
}

/* ─── Shared Components ─── */

function Reveal({ children, delay = 0 }: { children: React.ReactNode; delay?: number }) {
  const ref = useRef(null)
  const inView = useInView(ref, { once: true, margin: '-60px' })
  return (
    <motion.div
      ref={ref}
      initial={{ opacity: 0, y: 28 }}
      animate={inView ? { opacity: 1, y: 0 } : {}}
      transition={{ duration: 0.7, ease, delay }}
    >
      {children}
    </motion.div>
  )
}

/* ─── Spec Visual Placeholders ─── */

function SpecVisualChart() {
  const dots = Array.from({ length: 40 }, (_, i) => ({
    x: 8 + (i / 39) * 84,
    y: 20 + Math.sin(i * 0.4) * 15 + Math.random() * 20,
  }))
  return (
    <svg viewBox="0 0 100 60" style={{ width: '100%', height: 180 }}>
      <line x1="8" y1="55" x2="92" y2="55" stroke="#2a2b2d" strokeWidth="0.5" />
      <line x1="8" y1="5" x2="8" y2="55" stroke="#2a2b2d" strokeWidth="0.5" />
      {[15, 25, 35, 45].map(y => (
        <line key={y} x1="8" y1={y} x2="92" y2={y} stroke="#1a1b1d" strokeWidth="0.3" />
      ))}
      {dots.map((d, i) => (
        <circle key={i} cx={d.x} cy={d.y} r={1.2} fill="#8a8f98" opacity={0.5 + Math.random() * 0.5} />
      ))}
      {['Nov 2025', 'Dec 2025', 'Jan 2026', 'Feb 2026'].map((label, i) => (
        <text key={label} x={8 + i * 28} y={59} fontSize="2.5" fill="#62666D" fontFamily={MONO}>{label}</text>
      ))}
    </svg>
  )
}

function SpecVisualFeed() {
  const items = [
    { dot: '#4ADE80', title: 'Campaign update published', time: '2m ago' },
    { dot: '#60A5FA', title: 'New poll reached 100 votes', time: '14m ago' },
    { dot: '#F59E0B', title: 'Sentiment spike detected', time: '1h ago' },
    { dot: '#62666D', title: 'Weekly digest sent', time: '3h ago' },
  ]
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 0 }}>
      {items.map((item, i) => (
        <div
          key={i}
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '10px 0',
            borderBottom: i < items.length - 1 ? '1px solid #1a1b1d' : 'none',
          }}
        >
          <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: item.dot, flexShrink: 0 }} />
          <span style={{ fontSize: 12, color: '#D0D6E0', fontFamily: FONT, flex: 1 }}>{item.title}</span>
          <span style={{ fontSize: 11, color: '#62666D', fontFamily: MONO, flexShrink: 0 }}>{item.time}</span>
        </div>
      ))}
    </div>
  )
}

function SpecVisualBoard() {
  const cols = [
    { title: 'Backlog', count: 4, color: '#62666D' },
    { title: 'In Progress', count: 2, color: '#60A5FA' },
    { title: 'Live', count: 6, color: '#4ADE80' },
    { title: 'Closed', count: 3, color: '#8a8f98' },
  ]
  return (
    <div style={{ display: 'flex', gap: 8 }}>
      {cols.map(col => (
        <div key={col.title} style={{ flex: 1 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 6, marginBottom: 8 }}>
            <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: col.color }} />
            <span style={{ fontSize: 10, fontWeight: 600, color: '#8a8f98', fontFamily: FONT, textTransform: 'uppercase', letterSpacing: '0.05em' }}>{col.title}</span>
            <span style={{ fontSize: 10, color: '#62666D', fontFamily: MONO }}>{col.count}</span>
          </div>
          {Array.from({ length: Math.min(col.count, 3) }).map((_, i) => (
            <div
              key={i}
              style={{
                height: 28,
                borderRadius: 4,
                backgroundColor: '#1a1b1d',
                marginBottom: 4,
                border: '1px solid #2a2b2d',
              }}
            />
          ))}
        </div>
      ))}
    </div>
  )
}

function SpecVisualPipeline() {
  const steps = ['Ingest', 'Score', 'Triage', 'Publish']
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4 }}>
      {steps.map((step, i) => (
        <div key={step} style={{ display: 'flex', alignItems: 'center', gap: 4, flex: 1 }}>
          <div
            style={{
              flex: 1,
              height: 36,
              borderRadius: 6,
              backgroundColor: '#1a1b1d',
              border: '1px solid #2a2b2d',
              display: 'flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            <span style={{ fontSize: 10, fontWeight: 600, color: '#8a8f98', fontFamily: FONT }}>{step}</span>
          </div>
          {i < steps.length - 1 && (
            <svg width="12" height="12" viewBox="0 0 12 12" fill="none">
              <path d="M4 2l4 4-4 4" stroke="#62666D" strokeWidth="1.5" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          )}
        </div>
      ))}
    </div>
  )
}

function SpecVisualDashboard() {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
      <div style={{ display: 'flex', gap: 8 }}>
        {['Polls Active', 'Avg Velocity', 'Sources'].map(label => (
          <div
            key={label}
            style={{
              flex: 1,
              height: 52,
              borderRadius: 6,
              backgroundColor: '#1a1b1d',
              border: '1px solid #2a2b2d',
              padding: '8px 10px',
              display: 'flex',
              flexDirection: 'column',
              justifyContent: 'space-between',
            }}
          >
            <span style={{ fontSize: 9, color: '#62666D', fontFamily: MONO, textTransform: 'uppercase' }}>{label}</span>
            <span style={{ fontSize: 16, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>—</span>
          </div>
        ))}
      </div>
      <div
        style={{
          height: 80,
          borderRadius: 6,
          backgroundColor: '#1a1b1d',
          border: '1px solid #2a2b2d',
        }}
      />
    </div>
  )
}

function SpecVisual({ type }: { type?: TechSpec['visual'] }) {
  if (!type) return null
  return (
    <div
      style={{
        marginTop: 24,
        padding: 16,
        borderRadius: 8,
        backgroundColor: '#111214',
        border: '1px solid #1a1b1d',
      }}
    >
      {type === 'chart' && <SpecVisualChart />}
      {type === 'feed' && <SpecVisualFeed />}
      {type === 'board' && <SpecVisualBoard />}
      {type === 'pipeline' && <SpecVisualPipeline />}
      {type === 'dashboard' && <SpecVisualDashboard />}
    </div>
  )
}

/* ─── Tech Specs Sidebar ─── */

function TechSpecsSidebar({
  spec,
  onClose,
}: {
  spec: TechSpec | null
  onClose: () => void
}) {
  return (
    <AnimatePresence>
      {spec && (
        <>
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            onClick={onClose}
            style={{
              position: 'fixed',
              inset: 0,
              zIndex: 50,
              backgroundColor: 'rgba(0,0,0,0.5)',
            }}
          />
          <motion.aside
            initial={{ x: '100%' }}
            animate={{ x: 0 }}
            exit={{ x: '100%' }}
            transition={{ type: 'spring', damping: 30, stiffness: 300 }}
            style={{
              position: 'fixed',
              top: 0,
              right: 0,
              bottom: 0,
              width: 440,
              maxWidth: '90vw',
              zIndex: 51,
              backgroundColor: '#0A0A0B',
              borderLeft: '1px solid #1a1b1d',
              boxShadow: '-12px 0 40px rgba(0,0,0,0.3)',
              display: 'flex',
              flexDirection: 'column',
              overflowY: 'auto',
            }}
          >
            {/* Header */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                padding: '16px 20px',
                borderBottom: '1px solid #1a1b1d',
                position: 'sticky',
                top: 0,
                backgroundColor: '#0A0A0B',
                zIndex: 1,
              }}
            >
              <span
                style={{
                  fontSize: 10,
                  fontWeight: 600,
                  letterSpacing: '0.12em',
                  textTransform: 'uppercase',
                  color: '#62666D',
                  fontFamily: MONO,
                }}
              >
                Tech Specs
              </span>
              <button
                onClick={onClose}
                style={{
                  background: 'none',
                  border: '1px solid #2a2b2d',
                  borderRadius: 6,
                  cursor: 'pointer',
                  padding: '4px 8px',
                  color: '#62666D',
                  fontSize: 13,
                  lineHeight: 1,
                  display: 'flex',
                  alignItems: 'center',
                  justifyContent: 'center',
                }}
                aria-label="Close"
              >
                ✕
              </button>
            </div>

            {/* Content */}
            <div style={{ padding: '24px 20px 40px' }}>
              <span
                style={{
                  fontSize: 13,
                  color: '#62666D',
                  fontFamily: FONT,
                }}
              >
                {spec.number}
              </span>
              <h3
                style={{
                  fontSize: 28,
                  fontWeight: 600,
                  letterSpacing: '-0.6px',
                  lineHeight: 1.15,
                  color: '#F7F8F8',
                  fontFamily: FONT,
                  margin: '4px 0 0',
                }}
              >
                {spec.title}
              </h3>

              <h4
                style={{
                  fontSize: 13,
                  fontWeight: 600,
                  color: '#F7F8F8',
                  fontFamily: FONT,
                  margin: '28px 0 8px',
                }}
              >
                Overview
              </h4>
              <p
                style={{
                  fontSize: 13,
                  lineHeight: '21px',
                  color: '#8a8f98',
                  fontFamily: FONT,
                  margin: 0,
                }}
              >
                {spec.overview}
              </p>

              {spec.details && spec.details.length > 0 && (
                <>
                  <h4
                    style={{
                      fontSize: 13,
                      fontWeight: 600,
                      color: '#F7F8F8',
                      fontFamily: FONT,
                      margin: '28px 0 12px',
                    }}
                  >
                    Formats
                  </h4>
                  <table
                    style={{
                      width: '100%',
                      borderCollapse: 'collapse',
                      fontFamily: FONT,
                      fontSize: 13,
                    }}
                  >
                    <thead>
                      <tr style={{ borderBottom: '1px solid #1a1b1d' }}>
                        <th style={{ textAlign: 'left', padding: '8px 0', fontWeight: 600, color: '#8a8f98', fontSize: 12 }}>
                          Format
                        </th>
                        <th style={{ textAlign: 'left', padding: '8px 0', fontWeight: 600, color: '#8a8f98', fontSize: 12 }}>
                          Details
                        </th>
                      </tr>
                    </thead>
                    <tbody>
                      {spec.details.map(d => (
                        <tr key={d.label} style={{ borderBottom: '1px solid #141516' }}>
                          <td style={{ padding: '10px 16px 10px 0', color: '#F7F8F8', fontWeight: 500, whiteSpace: 'nowrap', verticalAlign: 'top' }}>
                            {d.label}
                          </td>
                          <td style={{ padding: '10px 0', color: '#8a8f98', lineHeight: '20px' }}>
                            {d.value}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </>
              )}

              <SpecVisual type={spec.visual} />
            </div>
          </motion.aside>
        </>
      )}
    </AnimatePresence>
  )
}

/* ─── Nav ─── */

function Nav() {
  return (
    <header
      style={{
        position: 'fixed',
        top: 0,
        left: 0,
        right: 0,
        zIndex: 40,
        backgroundColor: 'rgba(255,255,255,0.85)',
        backdropFilter: 'blur(12px)',
        WebkitBackdropFilter: 'blur(12px)',
      }}
    >
      <div
        style={{
          maxWidth: 1200,
          margin: '0 auto',
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'space-between',
          height: 56,
          paddingLeft: 24,
          paddingRight: 24,
        }}
      >
        <Link href="/" style={{ flexShrink: 0, display: 'flex', alignItems: 'center' }}>
          <Logo variant="full" />
        </Link>
        <div style={{ display: 'flex', alignItems: 'center', gap: 12 }}>
          <SignedOut>
            <SignInButton>
              <button
                style={{
                  fontSize: 14,
                  color: 'rgba(10,10,10,0.7)',
                  background: 'none',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: FONT,
                }}
              >
                Log in
              </button>
            </SignInButton>
            <SignUpButton>
              <button
                style={{
                  fontSize: 14,
                  fontWeight: 500,
                  color: '#fff',
                  backgroundColor: '#000',
                  borderRadius: 9999,
                  padding: '8px 16px',
                  border: 'none',
                  cursor: 'pointer',
                  fontFamily: FONT,
                }}
              >
                Sign up
              </button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Link
              href="/create"
              style={{
                fontSize: 14,
                fontWeight: 500,
                color: '#fff',
                backgroundColor: '#000',
                borderRadius: 9999,
                padding: '8px 16px',
                textDecoration: 'none',
                fontFamily: FONT,
              }}
            >
              Create
            </Link>
            <UserButton appearance={{ elements: { avatarBox: 'h-8 w-8' } }} />
          </SignedIn>
        </div>
      </div>
      <div style={{ height: 1, width: '100%', backgroundColor: '#E5E7EB' }} />
    </header>
  )
}

/* ─── Hero Product Mockup ─── */

function HeroProductMockup() {
  return (
    <div
      style={{
        backgroundColor: '#090a0b',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.08)',
      }}
    >
      <div
        style={{
          backgroundColor: '#101112',
          borderRadius: 12,
          overflow: 'hidden',
          position: 'relative',
          aspectRatio: '1320 / 720',
        }}
      >
        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 8,
            bottom: 8,
            width: 224,
            display: 'flex',
            flexDirection: 'column',
            gap: 4,
            padding: 8,
          }}
        >
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, padding: '4px 8px', borderRadius: 4 }}>
            <div style={{ width: 20, height: 20, borderRadius: 4, backgroundColor: '#1a1b1d' }} />
            <span style={{ fontSize: 14, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>SAUT</span>
          </div>
          {['Dashboard', 'Live Polls', 'Sentiment', 'Analytics', 'Reports', 'Integrations', 'Settings'].map((item, i) => (
            <div
              key={item}
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                padding: '6px 8px',
                borderRadius: 6,
                backgroundColor: i === 0 ? 'rgba(255,255,255,0.04)' : 'transparent',
                opacity: 0.8,
              }}
            >
              <div style={{ width: 14, height: 14, borderRadius: 3, backgroundColor: '#2a2b2d' }} />
              <span style={{ fontSize: 13, fontWeight: 600, color: i === 0 ? '#D0D6E0' : '#62666D', fontFamily: FONT }}>{item}</span>
            </div>
          ))}
        </div>

        <div
          style={{
            position: 'absolute',
            top: 8,
            left: 240,
            right: 8,
            bottom: 8,
            backgroundColor: '#121314',
            borderRadius: 7,
            border: '1px solid rgba(255,255,255,0.05)',
            overflow: 'hidden',
          }}
        >
          <div
            style={{
              height: 44,
              borderBottom: '1px solid rgba(255,255,255,0.05)',
              display: 'flex',
              alignItems: 'center',
              paddingLeft: 24,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>Sentiment Dashboard</span>
          </div>
          <div style={{ padding: 24, display: 'flex', flexDirection: 'column', gap: 16 }}>
            <div style={{ fontSize: 20, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>
              [Dashboard placeholder]
            </div>
            <div style={{ display: 'flex', gap: 12 }}>
              {[1, 2, 3].map(n => (
                <div
                  key={n}
                  style={{
                    flex: 1,
                    height: 120,
                    borderRadius: 6,
                    backgroundColor: 'rgba(255,255,255,0.03)',
                    border: '1px solid rgba(255,255,255,0.06)',
                  }}
                />
              ))}
            </div>
            <div
              style={{
                height: 200,
                borderRadius: 6,
                backgroundColor: 'rgba(255,255,255,0.02)',
                border: '1px solid rgba(255,255,255,0.06)',
              }}
            />
          </div>
        </div>
      </div>
    </div>
  )
}

/* ─── Hero ─── */

function Hero() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, -50])
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.97])

  return (
    <section ref={ref} style={{ paddingTop: 160, paddingLeft: 46, paddingRight: 46 }}>
      <div style={{ paddingLeft: 30 }}>
        <motion.h1
          initial={{ opacity: 0, y: 20 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.8, ease }}
          style={{
            fontSize: 64,
            fontWeight: 600,
            lineHeight: '64px',
            letterSpacing: '-1.41px',
            color: '#000',
            margin: 0,
            fontFamily: FONT,
          }}
        >
          Sentiment intelligence
          <br />
          for teams and organizations
        </motion.h1>

        <motion.p
          initial={{ opacity: 0, y: 14 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.7, ease, delay: 0.1 }}
          style={{
            marginTop: 20,
            fontSize: 15,
            lineHeight: '24px',
            letterSpacing: '-0.17px',
            color: '#8a8f98',
            maxWidth: 505,
            fontFamily: FONT,
          }}
        >
          Purpose-built for measuring how fast the world reacts.
          Designed for the AI era.
        </motion.p>
      </div>

      <motion.div
        initial={{ opacity: 0 }}
        animate={{ opacity: 1 }}
        transition={{ duration: 0.6, ease, delay: 0.18 }}
        style={{
          display: 'flex',
          justifyContent: 'flex-end',
          marginTop: -20,
          paddingRight: 30,
        }}
      >
        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 12,
            fontSize: 15,
            letterSpacing: '-0.17px',
            color: '#8a8f98',
            textDecoration: 'none',
            fontFamily: FONT,
          }}
        >
          <span style={{ fontWeight: 600, color: '#000' }}>New</span>
          Sentiment Velocity Engine v2 →
        </Link>
      </motion.div>

      <motion.div
        style={{ marginTop: 60, y, scale }}
        initial={{ opacity: 0, y: 60 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 1.2, ease: [0.16, 1, 0.3, 1], delay: 0.25 }}
      >
        <HeroProductMockup />
      </motion.div>
    </section>
  )
}

/* ─── Intro ─── */

function IntroSection() {
  return (
    <Reveal>
      <div style={{ padding: '100px 76px 0' }}>
        <h2
          style={{
            fontSize: 48,
            fontWeight: 600,
            lineHeight: '48px',
            letterSpacing: '-1.06px',
            fontFamily: FONT,
            margin: 0,
          }}
        >
          A new kind of intelligence tool.
          <span style={{ color: '#8a8f98' }}>
            {' '}Purpose-built for organizations that need to understand public sentiment in real time, with AI workflows at its core.
          </span>
        </h2>
      </div>
    </Reveal>
  )
}

/* ─── Feature Cards ─── */

function FeatureCard({
  label,
  title,
  description,
  showBorder,
}: {
  label: string
  title: string
  description: string
  showBorder: boolean
}) {
  return (
    <div
      style={{
        flex: 1,
        borderRight: showBorder ? '1px solid #E5E7EB' : 'none',
        paddingRight: showBorder ? 32 : 0,
      }}
    >
      <div
        style={{
          width: '100%',
          height: 388,
          borderRadius: 8,
          backgroundColor: '#f5f5f7',
          marginBottom: 0,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
        }}
      >
        <span style={{ fontSize: 13, color: '#8a8f98', fontFamily: MONO }}>[Illustration]</span>
      </div>
      <p
        style={{
          fontSize: 11.8,
          lineHeight: '16.8px',
          color: '#8a8f98',
          fontFamily: MONO,
          textTransform: 'uppercase',
          opacity: 0.5,
          marginTop: 12,
          marginBottom: 0,
        }}
      >
        {label}
      </p>
      <h3
        style={{
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: '-0.17px',
          lineHeight: '24px',
          color: '#000',
          fontFamily: FONT,
          marginTop: 4,
        }}
      >
        {title}
      </h3>
      <p
        style={{
          fontSize: 15,
          letterSpacing: '-0.17px',
          lineHeight: '24px',
          color: '#8a8f98',
          fontFamily: FONT,
          margin: 0,
        }}
      >
        {description}
      </p>
    </div>
  )
}

function FeatureCards() {
  return (
    <Reveal>
      <div style={{ display: 'flex', gap: 32, padding: '60px 76px 0' }}>
        <FeatureCard
          label="FIG 0.2"
          title="Built for sentiment"
          description="SAUT is shaped by the needs of newsrooms, governments, and enterprises tracking public opinion."
          showBorder
        />
        <FeatureCard
          label="FIG 0.3"
          title="Powered by AI agents"
          description="Designed for workflows shared by humans and agents. From sourcing voices to generating reports."
          showBorder
        />
        <FeatureCard
          label="FIG 0.4"
          title="Designed for speed"
          description="Reduces noise and surfaces what matters to help teams act on sentiment shifts in real time."
          showBorder={false}
        />
      </div>
    </Reveal>
  )
}

/* ─── Divider ─── */

function Divider() {
  return (
    <div style={{ padding: '0 46px' }}>
      <div style={{ height: 1, backgroundColor: '#E5E7EB', marginTop: 80 }} />
    </div>
  )
}

/* ─── Sub-Feature (clickable) ─── */

function SubFeature({
  number,
  label,
  onClick,
}: {
  number: string
  label: string
  onClick: () => void
}) {
  return (
    <button
      onClick={onClick}
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 15,
        letterSpacing: '-0.17px',
        lineHeight: '24px',
        fontFamily: FONT,
        background: 'none',
        border: 'none',
        cursor: 'pointer',
        padding: '4px 0',
        transition: 'color 0.15s',
      }}
      onMouseEnter={e => {
        (e.currentTarget.querySelector('.sf-label') as HTMLElement).style.color = '#000'
      }}
      onMouseLeave={e => {
        (e.currentTarget.querySelector('.sf-label') as HTMLElement).style.color = '#8a8f98'
      }}
    >
      <span style={{ color: '#62666D' }}>{number}</span>
      <span className="sf-label" style={{ color: '#8a8f98', transition: 'color 0.15s' }}>{label}</span>
    </button>
  )
}

/* ─── Numbered Section ─── */

function NumberedSection({
  number,
  linkLabel,
  heading,
  description,
  subFeatures,
  productHeight = 620,
  onSpecOpen,
}: {
  number: string
  linkLabel: string
  heading: React.ReactNode
  description: React.ReactNode
  subFeatures: { left: { n: string; l: string }[]; right: { n: string; l: string }[] }
  productHeight?: number
  onSpecOpen: (id: string) => void
}) {
  const allFeatures = [...subFeatures.left, ...subFeatures.right]
  const hasFeatures = allFeatures.length > 0

  return (
    <Reveal>
      <div style={{ padding: '90px 46px 0', position: 'relative' }}>
        <div style={{ display: 'flex', gap: 40 }}>
          <div style={{ width: 500, paddingLeft: 30, flexShrink: 0 }}>
            <h2
              style={{
                fontSize: 48,
                fontWeight: 600,
                lineHeight: '48px',
                letterSpacing: '-1.06px',
                fontFamily: FONT,
                margin: 0,
              }}
            >
              {heading}
            </h2>
          </div>

          <div style={{ flex: 1 }}>
            <p
              style={{
                fontSize: 24,
                letterSpacing: '-0.29px',
                lineHeight: '31.92px',
                color: '#000',
                fontFamily: FONT,
                margin: 0,
              }}
            >
              {description}
            </p>
            <Link
              href="/"
              style={{
                display: 'inline-flex',
                alignItems: 'center',
                gap: 12,
                marginTop: 48,
                fontSize: 15,
                letterSpacing: '-0.17px',
                color: '#8a8f98',
                textDecoration: 'none',
                fontFamily: FONT,
              }}
            >
              <span style={{ color: '#62666D' }}>{number}</span>
              <span>{linkLabel}</span>
              <span style={{ color: '#62666D' }}>→</span>
            </Link>
          </div>
        </div>

        <div
          style={{
            marginTop: 70,
            height: productHeight,
            borderRadius: 8,
            backgroundColor: '#f5f5f7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
          }}
        >
          <span style={{ fontSize: 13, color: '#8a8f98', fontFamily: MONO }}>[Product visual]</span>
        </div>

        {hasFeatures && (
          <div
            style={{
              display: 'flex',
              gap: 40,
              marginTop: 36,
              justifyContent: 'flex-end',
            }}
          >
            <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
              {subFeatures.left.map(f => (
                <SubFeature key={f.n} number={f.n} label={f.l} onClick={() => onSpecOpen(f.n)} />
              ))}
            </div>
            {subFeatures.right.length > 0 && (
              <>
                <div style={{ width: 1, backgroundColor: '#E5E7EB', alignSelf: 'stretch' }} />
                <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
                  {subFeatures.right.map(f => (
                    <SubFeature key={f.n} number={f.n} label={f.l} onClick={() => onSpecOpen(f.n)} />
                  ))}
                </div>
              </>
            )}
          </div>
        )}
      </div>
    </Reveal>
  )
}

/* ─── Changelog ─── */

function ChangelogEntry({
  title,
  description,
  date,
  dotColor,
}: {
  title: string
  description: string
  date: string
  dotColor: string
}) {
  return (
    <div style={{ flex: 1 }}>
      <div
        style={{
          width: 32,
          height: 32,
          borderRadius: 16,
          display: 'flex',
          alignItems: 'center',
          justifyContent: 'center',
          marginBottom: 16,
          position: 'relative',
        }}
      >
        <div
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: dotColor,
            opacity: dotColor === '#EB5757' ? 0.1 : 0.15,
            position: 'absolute',
          }}
        />
        <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dotColor, position: 'relative', zIndex: 1 }} />
      </div>
      <h4
        style={{
          fontSize: 15,
          fontWeight: 600,
          letterSpacing: '-0.17px',
          lineHeight: '24px',
          color: '#000',
          fontFamily: FONT,
          margin: 0,
        }}
      >
        {title}
      </h4>
      <p
        style={{
          fontSize: 15,
          letterSpacing: '-0.17px',
          lineHeight: '24px',
          color: '#8a8f98',
          fontFamily: FONT,
          margin: '8px 0 0',
          maxWidth: 280,
        }}
      >
        {description}
      </p>
      <p
        style={{
          fontSize: 11.8,
          lineHeight: '16.8px',
          color: '#62666D',
          fontFamily: MONO,
          textTransform: 'uppercase',
          marginTop: 20,
        }}
      >
        {date}
      </p>
    </div>
  )
}

function ChangelogSection() {
  return (
    <Reveal>
      <div style={{ padding: '90px 76px 0' }}>
        <h2
          style={{
            fontSize: 48,
            fontWeight: 600,
            lineHeight: '48px',
            letterSpacing: '-1.06px',
            fontFamily: FONT,
            margin: 0,
          }}
        >
          Changelog
        </h2>

        <div style={{ marginTop: 60, borderTop: '1px solid #E5E7EB', paddingTop: 32 }}>
          <div style={{ display: 'flex', gap: 0 }}>
            <ChangelogEntry
              title="AI-powered voice extraction"
              description="Automatically surface the most relevant voices from social conversations for every poll..."
              date="Feb 26, 2026"
              dotColor="#EB5757"
            />
            <ChangelogEntry
              title="Regional sentiment breakdowns"
              description="View sentiment data sliced by geographic region with real-time map visualizations..."
              date="Feb 12, 2026"
              dotColor="#62666D"
            />
            <ChangelogEntry
              title="SAUT MCP for integrations"
              description="Connect SAUT to your existing tools with the Model Context Protocol server..."
              date="Feb 4, 2026"
              dotColor="#62666D"
            />
            <ChangelogEntry
              title="Response velocity tracking"
              description="Measure how fast public opinion shifts with real-time velocity metrics on every poll..."
              date="Jan 28, 2026"
              dotColor="#62666D"
            />
          </div>
        </div>

        <Link
          href="/"
          style={{
            display: 'inline-flex',
            alignItems: 'center',
            gap: 6,
            marginTop: 40,
            fontSize: 15,
            letterSpacing: '-0.17px',
            lineHeight: '24px',
            color: '#8a8f98',
            textDecoration: 'none',
            fontFamily: FONT,
          }}
        >
          See all releases <span style={{ color: '#62666D' }}>→</span>
        </Link>
      </div>
    </Reveal>
  )
}

/* ─── Testimonials ─── */

function TestimonialCard({
  quote,
  name,
  role,
  bgColor,
  textColor,
}: {
  quote: React.ReactNode
  name: string
  role: string
  bgColor: string
  textColor: string
}) {
  return (
    <div
      style={{
        flex: 1,
        borderRadius: 8,
        backgroundColor: bgColor,
        padding: '24px 32px',
        display: 'flex',
        flexDirection: 'column',
        justifyContent: 'space-between',
        minHeight: 480,
        overflow: 'hidden',
      }}
    >
      <p
        style={{
          fontSize: 32,
          fontWeight: 400,
          letterSpacing: '-0.7px',
          lineHeight: '36px',
          color: textColor,
          fontFamily: FONT,
          margin: 0,
        }}
      >
        {quote}
      </p>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, paddingTop: 32 }}>
        <div style={{ width: 64, height: 64, borderRadius: 32, backgroundColor: 'rgba(0,0,0,0.08)' }} />
        <div style={{ borderLeft: '1px solid rgba(8,8,10,0.05)', paddingLeft: 19 }}>
          <p style={{ fontSize: 14, fontWeight: 600, letterSpacing: '-0.18px', lineHeight: '21px', color: textColor, fontFamily: FONT, margin: 0 }}>
            {name}
          </p>
          <p style={{ fontSize: 14, letterSpacing: '-0.18px', lineHeight: '21px', color: textColor, fontFamily: FONT, margin: 0 }}>
            {role}
          </p>
        </div>
      </div>
    </div>
  )
}

function TestimonialsSection() {
  return (
    <Reveal>
      <div style={{ padding: '60px 46px 0' }}>
        <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'baseline', paddingLeft: 32, paddingRight: 32 }}>
          <p
            style={{
              fontSize: 15,
              letterSpacing: '-0.17px',
              lineHeight: '24px',
              color: '#8a8f98',
              fontFamily: FONT,
              margin: 0,
            }}
          >
            Trusted by organizations worldwide. From media to government.
          </p>
          <Link
            href="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: 15,
              letterSpacing: '-0.17px',
              lineHeight: '24px',
              color: '#8a8f98',
              textDecoration: 'none',
              fontFamily: FONT,
              flexShrink: 0,
            }}
          >
            Customer stories <span style={{ color: '#62666D' }}>→</span>
          </Link>
        </div>

        <div
          style={{
            display: 'flex',
            gap: 12,
            marginTop: 32,
            borderRadius: 20,
            border: '1px solid #E5E7EB',
            padding: 12,
          }}
        >
          <TestimonialCard
            quote="SAUT gives us a pulse on public opinion that used to take weeks of polling. Now it's real-time."
            name="[Name]"
            role="[Organization]"
            bgColor="#ffffff"
            textColor="#08090A"
          />
          <TestimonialCard
            quote="The speed at which we can track sentiment shifts has completely changed how we cover breaking news."
            name="[Name]"
            role="[Organization]"
            bgColor="#E4F222"
            textColor="#08090A"
          />
        </div>
      </div>
    </Reveal>
  )
}

/* ─── CTA ─── */

function CTASection() {
  return (
    <Reveal>
      <div style={{ padding: '120px 46px 80px', textAlign: 'center' }}>
        <h2
          style={{
            fontSize: 72,
            fontWeight: 600,
            lineHeight: '72px',
            letterSpacing: '-1.58px',
            fontFamily: FONT,
            margin: '0 auto',
          }}
        >
          Built for the future.
          <br />
          Available today.
        </h2>

        <div style={{ display: 'flex', justifyContent: 'center', gap: 12, marginTop: 32 }}>
          <Link
            href="/signup"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 40,
              padding: '0 20px',
              borderRadius: 6,
              backgroundColor: '#000',
              fontSize: 15,
              fontWeight: 600,
              color: '#fff',
              textDecoration: 'none',
              fontFamily: FONT,
            }}
          >
            Get started
          </Link>
          <Link
            href="/enterprise/contact"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
              height: 40,
              padding: '0 20px',
              borderRadius: 6,
              backgroundColor: '#fff',
              border: '1px solid #E5E7EB',
              fontSize: 15,
              fontWeight: 600,
              color: '#000',
              textDecoration: 'none',
              fontFamily: FONT,
            }}
          >
            Contact sales
          </Link>
        </div>
      </div>
    </Reveal>
  )
}

/* ─── Page ─── */

export function EnterpriseClient() {
  const [activeSpec, setActiveSpec] = useState<string | null>(null)
  const openSpec = useCallback((id: string) => setActiveSpec(id), [])
  const closeSpec = useCallback(() => setActiveSpec(null), [])

  useEffect(() => {
    function handleKey(e: KeyboardEvent) {
      if (e.key === 'Escape') setActiveSpec(null)
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [])

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fff', color: '#000' }}>
      <Nav />
      <TechSpecsSidebar spec={activeSpec ? TECH_SPECS[activeSpec] ?? null : null} onClose={closeSpec} />

      <main style={{ maxWidth: 1440, margin: '0 auto', width: '100%' }}>
        <Hero />
        <IntroSection />
        <FeatureCards />

        <Divider />
        <NumberedSection
          number="1.0"
          linkLabel="Intake"
          heading={<>Make sentiment<br />operations self-driving</>}
          description="Turn social conversations and public discourse into actionable sentiment polls that are sourced, scored, and published for the right audience."
          subFeatures={{
            left: [
              { n: '1.1', l: 'SAUT Agent' },
              { n: '1.3', l: 'Source Requests' },
            ],
            right: [
              { n: '1.2', l: 'Triage' },
              { n: '1.4', l: 'SAUT Asks' },
            ],
          }}
          onSpecOpen={openSpec}
        />

        <Divider />
        <NumberedSection
          number="2.0"
          linkLabel="Plan"
          heading={<>Define the<br />coverage direction</>}
          description="Plan and coordinate sentiment campaigns from idea to launch. Align your team with initiatives, topic roadmaps, and clear editorial briefs."
          subFeatures={{
            left: [
              { n: '2.1', l: 'Projects' },
              { n: '2.3', l: 'Initiatives' },
            ],
            right: [
              { n: '2.2', l: 'Documents' },
              { n: '2.4', l: 'Visual Planning' },
            ],
          }}
          onSpecOpen={openSpec}
        />

        <Divider />
        <NumberedSection
          number="3.0"
          linkLabel="Build"
          heading={<>Move work forward<br />across teams and agents</>}
          description="Deploy AI agents that work alongside your team. Handle complex sentiment pipelines together or delegate entire poll operations end-to-end."
          subFeatures={{
            left: [
              { n: '3.1', l: 'Issues' },
              { n: '3.3', l: 'SAUT MCP' },
              { n: '3.5', l: 'Cycles' },
            ],
            right: [
              { n: '3.2', l: 'Agents' },
              { n: '3.4', l: 'Pipeline Automations' },
            ],
          }}
          onSpecOpen={openSpec}
        />

        <Divider />
        <NumberedSection
          number="4.0"
          linkLabel="Review (Coming soon)"
          heading={<>Review outputs<br />and agent work</>}
          description="Understand poll quality at a glance with structured diffs for human and agent output. Review, discuss, and approve — all within SAUT."
          subFeatures={{ left: [], right: [] }}
          productHeight={580}
          onSpecOpen={openSpec}
        />

        <Divider />
        <NumberedSection
          number="5.0"
          linkLabel="Monitor"
          heading={<>Understand<br />sentiment at scale</>}
          description="Take the guesswork out of public opinion tracking with live dashboards, sentiment analytics, and alerts that surface what needs your attention."
          subFeatures={{
            left: [
              { n: '5.1', l: 'Pulse' },
              { n: '5.3', l: 'Dashboards' },
            ],
            right: [
              { n: '5.2', l: 'Insights' },
            ],
          }}
          onSpecOpen={openSpec}
        />

        <Divider />
        <ChangelogSection />
        <TestimonialsSection />
        <CTASection />
      </main>
    </div>
  )
}
