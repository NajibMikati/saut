'use client'

import { useState, useEffect, useRef } from 'react'
import { motion, AnimatePresence, useScroll, useTransform } from 'framer-motion'
import Link from 'next/link'
import {
  SignInButton,
  SignUpButton,
  SignedIn,
  SignedOut,
  UserButton,
} from '@clerk/nextjs'
import { Logo } from '@/components/layout/Logo'

const ease = [0.25, 0.1, 0.25, 1] as const

function Nav() {
  return (
    <header className="sticky top-0 z-40 bg-bg/80 backdrop-blur-md">
      <div className="mx-auto flex h-14 max-w-[1200px] items-center justify-between px-4 sm:px-6">
        <Link href="/" className="shrink-0">
          <Logo variant="full" />
        </Link>
        <div className="flex items-center gap-2 sm:gap-3">
          <SignedOut>
            <SignInButton>
              <button className="text-xs sm:text-sm text-text/70 hover:text-text transition-colors cursor-pointer whitespace-nowrap">
                Log in
              </button>
            </SignInButton>
            <SignUpButton>
              <button className="rounded-full bg-black px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-medium text-white transition-colors hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90 cursor-pointer whitespace-nowrap">
                Sign up
              </button>
            </SignUpButton>
          </SignedOut>
          <SignedIn>
            <Link
              href="/create"
              className="rounded-full bg-black px-3 py-1.5 text-xs sm:px-4 sm:py-2 sm:text-sm font-medium text-white transition-colors hover:bg-black/80 dark:bg-white dark:text-black dark:hover:bg-white/90 whitespace-nowrap"
            >
              Create
            </Link>
            <UserButton
              appearance={{ elements: { avatarBox: 'h-7 w-7 sm:h-8 sm:w-8' } }}
            />
          </SignedIn>
        </div>
      </div>
      <div className="h-px w-full bg-border" />
    </header>
  )
}

const WORDS = ['newsrooms', 'enterprises', 'governments', 'markets']

function Hero() {
  const [wi, setWi] = useState(0)

  useEffect(() => {
    const id = setInterval(() => setWi(i => (i + 1) % WORDS.length), 3000)
    return () => clearInterval(id)
  }, [])

  const ref = useRef<HTMLDivElement>(null)
  const { scrollYProgress } = useScroll({
    target: ref,
    offset: ['start start', 'end start'],
  })
  const y = useTransform(scrollYProgress, [0, 1], [0, -50])
  const scale = useTransform(scrollYProgress, [0, 0.5], [1, 0.97])

  return (
    <section ref={ref}>
      <div
        className="mx-auto max-w-[1200px] px-6 sm:px-10 lg:px-20"
        style={{ paddingTop: 160, paddingBottom: 40 }}
      >
        <motion.h1
          className="text-[40px] sm:text-[52px] lg:text-[64px] font-[510] leading-[1] text-text"
          style={{ letterSpacing: '-0.022em' }}
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease }}
        >
          Sentiment intelligence
          <br />
          for{' '}
          <span
            className="relative inline-block overflow-hidden align-bottom"
            style={{ height: '1.05em' }}
          >
            <AnimatePresence mode="wait" initial={false}>
              <motion.span
                key={WORDS[wi]}
                className="absolute left-0 text-muted"
                initial={{ y: '100%', opacity: 0 }}
                animate={{ y: 0, opacity: 1 }}
                exit={{ y: '-100%', opacity: 0 }}
                transition={{ duration: 0.3, ease }}
              >
                {WORDS[wi]}
              </motion.span>
            </AnimatePresence>
          </span>
        </motion.h1>

        <motion.p
          className="mt-7 max-w-[420px] text-[15px] leading-[1.6]"
          style={{
            fontFamily: 'var(--font-inter), system-ui, sans-serif',
            color: '#8a8f98',
          }}
          initial={{ opacity: 0, y: 12 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.6, ease, delay: 0.08 }}
        >
          Purpose-built for measuring how fast the world reacts.
          Designed for the AI era.
        </motion.p>

        <motion.div
          style={{ marginTop: 160, y, scale }}
          initial={{ opacity: 0, y: 40 }}
          animate={{ opacity: 1, y: 0 }}
          transition={{ duration: 0.9, ease: [0.16, 1, 0.3, 1], delay: 0.2 }}
        >
          <ProductFrame />
        </motion.div>
      </div>
    </section>
  )
}

function ProductFrame() {
  return (
    <div
      className="rounded-xl overflow-hidden"
      style={{
        border: '1px solid rgba(0,0,0,0.08)',
        boxShadow:
          '0 0 0 1px rgba(0,0,0,0.03), 0 24px 68px -12px rgba(0,0,0,0.10)',
      }}
    >
      <div
        className="flex items-center h-10 px-4"
        style={{
          backgroundColor: 'var(--color-bg)',
          borderBottom: '1px solid var(--color-border)',
        }}
      >
        <div className="flex gap-[6px]">
          <span className="w-[10px] h-[10px] rounded-full" style={{ backgroundColor: 'var(--color-border)' }} />
          <span className="w-[10px] h-[10px] rounded-full" style={{ backgroundColor: 'var(--color-border)' }} />
          <span className="w-[10px] h-[10px] rounded-full" style={{ backgroundColor: 'var(--color-border)' }} />
        </div>
        <div className="flex-1 flex justify-center">
          <span
            className="text-[11px]"
            style={{
              fontFamily: 'var(--font-geist-mono), monospace',
              color: 'rgba(156,163,175,0.6)',
            }}
          >
            app.saut.ai
          </span>
        </div>
        <div className="w-[54px]" />
      </div>
      <div
        className="aspect-[16/10]"
        style={{
          background: 'linear-gradient(to bottom, var(--color-card), var(--color-bg))',
        }}
      />
    </div>
  )
}

export function EnterpriseClient() {
  return (
    <div className="min-h-screen bg-bg text-text">
      <Nav />
      <Hero />
    </div>
  )
}
