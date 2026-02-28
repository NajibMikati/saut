'use client'

import { useRef } from 'react'
import { motion, useScroll, useTransform, useInView } from 'framer-motion'
import Link from 'next/link'
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { Logo } from '@/components/layout/Logo'

const FONT = "'SF Pro Display', 'SF Pro Display Placeholder', Inter, -apple-system, BlinkMacSystemFont, sans-serif"
const MONO = 'Menlo, monospace'
const ease = [0.25, 0.1, 0.25, 1] as const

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

function HeroProductMockup() {
  return (
    <div
      style={{
        backgroundColor: '#090a0b',
        borderRadius: 12,
        overflow: 'hidden',
        border: '1px solid rgba(255,255,255,0.08)',
        position: 'relative',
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
        {/* Sidebar */}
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

        {/* Main content */}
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
          {/* Header bar */}
          <div
            style={{
              height: 44,
              borderBottom: '1px solid rgba(255,255,255,0.05)',
              display: 'flex',
              alignItems: 'center',
              paddingLeft: 24,
              gap: 12,
            }}
          >
            <span style={{ fontSize: 12, fontWeight: 600, color: '#D0D6E0', fontFamily: FONT }}>Sentiment Dashboard</span>
          </div>

          {/* Content area placeholder */}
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

function Hero() {
  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({ target: ref, offset: ['start start', 'end start'] })
  const y = useTransform(scrollYProgress, [0, 1], [0, -50])
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.97])

  return (
    <section ref={ref} style={{ paddingTop: 200, paddingLeft: 46, paddingRight: 46 }}>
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
          The product development
          <br />
          system for teams and agents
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
          Purpose-built for planning and building products. Designed for the AI era.
        </motion.p>
      </div>

      {/* Pill link - right aligned */}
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
          <span style={{ fontWeight: 600, color: '#D0D6E0' }}>New</span>
          Sentiment Velocity Engine v2 →
        </Link>
      </motion.div>

      {/* Product screenshot */}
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
          A new species of product tool.
          <span style={{ color: '#8a8f98' }}>
            {' '}Purpose-built for modern teams with AI workflows at its core, Linear sets a new standard for planning and building products.
          </span>
        </h2>
      </div>
    </Reveal>
  )
}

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
        borderRight: showBorder ? '1px solid rgba(255,255,255,0.08)' : 'none',
        paddingRight: showBorder ? 32 : 0,
      }}
    >
      {/* Placeholder illustration */}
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
        <span style={{ fontSize: 14, color: '#8a8f98', fontFamily: MONO }}>[Illustration placeholder]</span>
      </div>
      <p
        style={{
          fontSize: 11.8,
          lineHeight: '16.8px',
          color: '#8a8f98',
          fontFamily: MONO,
          textTransform: 'uppercase' as const,
          opacity: 0.4,
          marginTop: 0,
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
          marginTop: 0,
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
      <div
        style={{
          display: 'flex',
          gap: 32,
          padding: '60px 76px 0',
        }}
      >
        <FeatureCard
          label="FIG 0.2"
          title="Built for purpose"
          description="Linear is shaped by the practices and principles of world-class product teams."
          showBorder
        />
        <FeatureCard
          label="FIG 0.3"
          title="Powered by AI agents"
          description="Designed for workflows shared by humans and agents. From drafting PRDs to pushing PRs."
          showBorder
        />
        <FeatureCard
          label="FIG 0.4"
          title="Designed for speed"
          description="Reduces noise and restores momentum to help teams ship with high velocity and focus."
          showBorder={false}
        />
      </div>
    </Reveal>
  )
}

function Divider() {
  return (
    <div style={{ padding: '0 0' }}>
      <div style={{ height: 1, backgroundColor: '#000', margin: '80px 0 0' }} />
      <div style={{ height: 1, backgroundColor: 'rgba(255,255,255,0.08)' }} />
    </div>
  )
}

function SubFeature({ number, label }: { number: string; label: string }) {
  return (
    <div
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 8,
        fontSize: 15,
        letterSpacing: '-0.17px',
        lineHeight: '24px',
        fontFamily: FONT,
      }}
    >
      <span style={{ color: '#62666D' }}>{number}</span>
      <span style={{ color: '#8a8f98' }}>{label}</span>
    </div>
  )
}

function NumberedSection({
  number,
  linkLabel,
  heading,
  description,
  subFeatures,
  productHeight = 620,
}: {
  number: string
  linkLabel: string
  heading: React.ReactNode
  description: React.ReactNode
  subFeatures: { left: { n: string; l: string }[]; right: { n: string; l: string }[] }
  productHeight?: number
}) {
  return (
    <Reveal>
      <div style={{ padding: '90px 46px 0', position: 'relative' }}>
        <div style={{ display: 'flex', gap: 40 }}>
          {/* Left - heading */}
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

          {/* Right - description + link */}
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

        {/* Product visual placeholder */}
        <div
          style={{
            marginTop: 70,
            height: productHeight,
            borderRadius: 8,
            backgroundColor: '#f5f5f7',
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'center',
            overflow: 'hidden',
          }}
        >
          <span style={{ fontSize: 14, color: '#8a8f98', fontFamily: MONO }}>[Product visual placeholder]</span>
        </div>

        {/* Sub-features */}
        <div
          style={{
            display: 'flex',
            gap: 40,
            marginTop: 36,
            paddingLeft: 658,
          }}
        >
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {subFeatures.left.map(f => (
              <SubFeature key={f.n} number={f.n} label={f.l} />
            ))}
          </div>
          <div style={{ width: 1, backgroundColor: 'rgba(255,255,255,0.08)', alignSelf: 'stretch' }} />
          <div style={{ display: 'flex', flexDirection: 'column', gap: 4 }}>
            {subFeatures.right.map(f => (
              <SubFeature key={f.n} number={f.n} label={f.l} />
            ))}
          </div>
        </div>
      </div>
    </Reveal>
  )
}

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
        }}
      >
        <div
          style={{
            width: 20,
            height: 20,
            borderRadius: 10,
            backgroundColor: dotColor,
            opacity: dotColor === '#EB5757' ? 0.1 : 0.2,
            position: 'absolute',
          }}
        />
        <div style={{ width: 6, height: 6, borderRadius: 3, backgroundColor: dotColor, position: 'relative' }} />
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
          textTransform: 'uppercase' as const,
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

        <div style={{ marginTop: 60, borderTop: '1px solid rgba(255,255,255,0.08)', paddingTop: 32 }}>
          <div style={{ display: 'flex', gap: 0 }}>
            <ChangelogEntry
              title="Deeplink to AI coding tools"
              description="Starting an issue used to mean manually creating a feature branch.…"
              date="Feb 26, 2026"
              dotColor="#EB5757"
            />
            <ChangelogEntry
              title="Advanced filters and share issues in …"
              description="Refine your searches, views, and dashboards with advanced filters.…"
              date="Feb 12, 2026"
              dotColor="#62666D"
            />
            <ChangelogEntry
              title="Linear MCP for product management"
              description="We've expanded Linear's MCP server with support for initiatives, project…"
              date="Feb 4, 2026"
              dotColor="#62666D"
            />
            <ChangelogEntry
              title="Time in status"
              description="Time spent in individual statuses is now tracked and available throughou…"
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
        position: 'relative',
      }}
    >
      <div>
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
      </div>
      <div style={{ display: 'flex', alignItems: 'center', gap: 16, marginTop: 'auto', paddingTop: 32 }}>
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
        <p
          style={{
            fontSize: 15,
            letterSpacing: '-0.17px',
            lineHeight: '24px',
            color: '#8a8f98',
            fontFamily: FONT,
            paddingLeft: 32,
          }}
        >
          Linear powers over <span style={{ fontWeight: 600, color: '#000' }}>20,000</span> product teams. From ambitious startups to major enterprises.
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
            float: 'right',
            marginTop: -20,
          }}
        >
          Customer stories <span style={{ color: '#62666D' }}>→</span>
        </Link>

        <div
          style={{
            display: 'flex',
            gap: 12,
            marginTop: 32,
            borderRadius: 20,
            border: '1px solid #23252a',
            overflow: 'hidden',
            padding: 12,
          }}
        >
          <TestimonialCard
            quote={<>You just have to use it and you will see, you will just feel it.</>}
            name="Gabriel Peal"
            role="OpenAI"
            bgColor="#ffffff"
            textColor="#08090A"
          />
          <TestimonialCard
            quote={<>Our speed is intense and Linear helps us be action biased.</>}
            name="Nik Koblov"
            role="Head of Engineering, Ramp"
            bgColor="#E4F222"
            textColor="#08090A"
          />
        </div>
      </div>
    </Reveal>
  )
}

function CTASection() {
  return (
    <Reveal>
      <div
        style={{
          padding: '120px 46px 80px',
          textAlign: 'center',
        }}
      >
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
              width: 114,
              height: 40,
              borderRadius: 4,
              backgroundColor: '#e6e6e6',
              border: '1px solid #e6e6e6',
              fontSize: 15,
              fontWeight: 600,
              color: '#08090A',
              textDecoration: 'none',
              fontFamily: FONT,
              boxShadow: '0 0 1px rgba(0,0,0,0.08), 0 1px 1px rgba(0,0,0,0.07), 0 3px 2px rgba(0,0,0,0.04)',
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
              width: 132,
              height: 40,
              borderRadius: 4,
              backgroundColor: '#28282c',
              border: '1px solid #3e3e44',
              fontSize: 15,
              fontWeight: 600,
              color: '#F7F8F8',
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

export function EnterpriseClient() {
  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#fff', color: '#000', overflowX: 'hidden' }}>
      <Nav />
      <main style={{ maxWidth: 1440, margin: '0 auto', width: '100%' }}>
        <Hero />

        <IntroSection />
        <FeatureCards />

        <Divider />
        <NumberedSection
          number="1.0"
          linkLabel="Intake"
          heading={<>Make product<br />operations self-driving</>}
          description="Turn conversations and customer feedback into actionable issues that are routed, labeled, and prioritized for the right team."
          subFeatures={{
            left: [
              { n: '1.1', l: 'Linear Agent' },
              { n: '1.3', l: 'Customer Requests' },
            ],
            right: [
              { n: '1.2', l: 'Triage' },
              { n: '1.4', l: 'Linear Asks' },
            ],
          }}
        />

        <Divider />
        <NumberedSection
          number="2.0"
          linkLabel="Plan"
          heading={<>Define the<br />product direction</>}
          description="Plan and navigate from idea to launch. Align your team with product initiatives, strategic roadmaps, and clear, up-to-date PRDs."
          subFeatures={{
            left: [
              { n: '2.1', l: 'Projects' },
              { n: '2.3', l: 'Initiatives' },
            ],
            right: [
              { n: '2.2', l: 'Documents' },
              { n: '2.4', l: 'Visual planning' },
            ],
          }}
        />

        <Divider />
        <NumberedSection
          number="3.0"
          linkLabel="Build"
          heading={<>Move work forward<br />across teams and agents</>}
          description="Build and deploy AI agents that work alongside your team. Work on complex tasks together or delegate entire issues end-to-end."
          subFeatures={{
            left: [
              { n: '3.1', l: 'Issues' },
              { n: '3.3', l: 'Linear MCP' },
              { n: '3.5', l: 'Cycles' },
            ],
            right: [
              { n: '3.2', l: 'Agents' },
              { n: '3.4', l: 'Git automations' },
            ],
          }}
        />

        <Divider />
        <NumberedSection
          number="4.0"
          linkLabel="Reviews (Coming soon)"
          heading={<>Review PRs and<br />agent output</>}
          description="Understand code changes at a glance with structural diffs for human and agent output. Review, discuss, and merge — all within Linear."
          subFeatures={{ left: [], right: [] }}
          productHeight={580}
        />

        <Divider />
        <NumberedSection
          number="5.0"
          linkLabel="Monitor"
          heading={<>Understand<br />progress at scale</>}
          description="Take the guesswork out of product development with project updates, analytics, and dashboards that surface what needs your attention."
          subFeatures={{
            left: [
              { n: '5.1', l: 'Pulse' },
              { n: '5.3', l: 'Dashboards' },
            ],
            right: [
              { n: '5.2', l: 'Insights' },
            ],
          }}
        />

        <Divider />
        <ChangelogSection />
        <TestimonialsSection />
        <CTASection />
      </main>
    </div>
  )
}
