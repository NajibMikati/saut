'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Navbar } from '@/components/layout/Navbar'

export default function AboutPage(): React.ReactElement {
  const router = useRouter()
  const [search, setSearch] = useState('')

  return (
    <div className="bg-bg min-h-screen">
      <Navbar
        activeCategory=""
        onCategoryChange={(cat) => router.push(`/?category=${cat}`)}
        search={search}
        onSearchChange={setSearch}
      />

      <main className="mx-auto max-w-[780px] px-6 pt-14 pb-28">

        {/* Hero */}
        <h1 className="text-[38px] sm:text-[48px] font-bold tracking-tight leading-[1.1] text-text mb-8">
          About Saut
        </h1>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            Saut is sentiment velocity infrastructure that transforms breaking news and high-velocity public discourse
            into structured, real-time reaction signals. It continuously ingests global headlines and rapidly spreading
            content, detects emerging events, and models how quickly and intensely public sentiment shifts as stories
            unfold. From <Link href="https://en.wikipedia.org/wiki/Trade_war" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">trade policy</Link> to{' '}
            <Link href="https://en.wikipedia.org/wiki/Earnings_call" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">earnings calls</Link>, from{' '}
            <Link href="https://en.wikipedia.org/wiki/Climate_change" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">climate summits</Link> to{' '}
            <Link href="https://en.wikipedia.org/wiki/Geopolitics" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">geopolitical crises</Link>,
            Saut measures the direction, acceleration, and intensity of public reaction during the moments when timing
            matters most.
          </p>

          <p>
            The name carries three layers of meaning. <strong className="text-text">SAUT</strong> stands for{' '}
            <strong className="text-text">S</strong>entiment <strong className="text-text">A</strong>nalysis in{' '}
            <strong className="text-text">U</strong>niversal <strong className="text-text">T</strong>ime, reflecting
            the platform's purpose: measuring public reaction as it happens, globally, without delay. In English, it
            echoes "sought," the act of searching for something that matters. And in Arabic,{' '}
            <span className="text-text font-medium">saut</span> (<span className="text-text font-medium" dir="rtl">صوت</span>) means "voice," the
            most fundamental unit of public expression. All three meanings converge on the same idea: finding the
            signal in how people respond to the world.
          </p>
        </div>

        {/* Featured In */}
        <div className="mt-16 mb-16">
          <p className="text-center text-[13px] text-text-tertiary font-medium tracking-wide mb-6">Built with data from</p>
          <div className="flex flex-wrap items-center justify-center gap-x-10 gap-y-4">
            <Link href="https://x.com" target="_blank" className="text-[15px] font-bold tracking-tight text-text-tertiary hover:text-text transition-colors">𝕏</Link>
            <Link href="https://reddit.com" target="_blank" className="text-[15px] font-bold tracking-tight text-text-tertiary hover:text-text transition-colors">Reddit</Link>
            <Link href="https://news.google.com" target="_blank" className="text-[15px] font-bold tracking-tight text-text-tertiary hover:text-text transition-colors">Google News</Link>
            <Link href="https://newsdata.io" target="_blank" className="text-[15px] font-bold tracking-tight text-text-tertiary hover:text-text transition-colors">NewsData</Link>
            <Link href="https://worldnewsapi.com" target="_blank" className="text-[15px] font-bold tracking-tight text-text-tertiary hover:text-text transition-colors">WorldNewsAPI</Link>
            <Link href="https://kalshi.com" target="_blank" className="text-[15px] font-bold tracking-tight text-text-tertiary hover:text-text transition-colors">Kalshi</Link>
            <Link href="https://polymarket.com" target="_blank" className="text-[15px] font-bold tracking-tight text-text-tertiary hover:text-text transition-colors">Polymarket</Link>
          </div>
        </div>

        {/* The Problem */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">The Problem</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary mb-16">
          <p>
            Every day, millions of people react to the world in real time. A policy is announced, a company stumbles,
            a headline breaks. Within minutes, public sentiment begins to move. That movement carries direction. It
            carries intensity. It carries momentum.
          </p>

          <p>
            Almost none of it is captured properly.
          </p>

          <p>
            Traditional <Link href="https://en.wikipedia.org/wiki/Opinion_poll" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">polling</Link> was
            designed for a slower world. It measures stated preferences under controlled conditions, days or weeks
            after the moment that mattered. By the time results arrive, the story has moved. The reaction has already
            shaped the outcome. The data is stale before it is published.
          </p>

          <p>
            Social media dashboards track volume but not velocity. They count mentions but do not measure whether
            sentiment is accelerating, decelerating, or reversing. They show what people said but not how fast the
            conversation is shifting or whether the pattern is unusual relative to historical baselines.
          </p>

          <p>
            This gap between when public sentiment shifts and when institutions can measure it is not a technology
            problem. It is a structural one. It has existed for decades. It has only widened as the speed of
            information has accelerated.
          </p>
        </div>

        {/* How Saut Works */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">How Saut Works</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary mb-16">
          <p>
            The platform operates on a dual-layer signal architecture.
          </p>

          <p>
            The first layer is passive extraction. Saut aggregates engagement acceleration, topic spread, and
            sentiment momentum across public content streams. It monitors{' '}
            <Link href="https://x.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">X</Link>,{' '}
            <Link href="https://reddit.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Reddit</Link>,{' '}
            online forums, and global news from sources like{' '}
            <Link href="https://newsdata.io" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">NewsData</Link>,{' '}
            <Link href="https://worldnewsapi.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">WorldNewsAPI</Link>,{' '}
            and <Link href="https://news.google.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Google News</Link>.
            This layer listens for velocity, not volume. A story with 200 comments in 10 minutes matters more than a
            story with 10,000 comments over a week. The system identifies when engagement patterns deviate from
            normal baselines and flags emerging events before they reach mainstream awareness.
          </p>

          <p>
            The second layer is structured reaction. When an event crosses the engagement threshold, Saut generates
            an event-linked micro-poll that captures directional sentiment alongside conviction intensity from
            voluntary participants. These are not opinion surveys. They are real-time reaction instruments, designed
            to measure which way sentiment is moving and how fast.
          </p>

          <p>
            These two signal layers are fused through a modeling layer that produces{' '}
            <Link href="https://en.wikipedia.org/wiki/Velocity" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">velocity curves</Link>,
            intensity distributions, polarization spread indicators, and anomaly alerts when reaction patterns deviate
            from historical baselines. The output includes confidence scores that reflect signal stability and noise
            levels. Consumers of the data know how much to trust it at any given moment.
          </p>

          <p>
            Every poll on Saut is enriched with multi-platform social discourse, classified by stance and relevance
            using large language models, tagged with geographic context, and benchmarked against prediction market
            odds where available. The result is not a simple bar chart of who clicked what. It is a structured
            intelligence layer over the raw noise of public reaction.
          </p>
        </div>

        {/* Sentiment Velocity */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">Sentiment Velocity</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary mb-16">
          <p>
            The core concept behind Saut is sentiment velocity: the rate at which public opinion changes direction
            and intensity around a specific event.
          </p>

          <p>
            Traditional sentiment analysis tells you that 62% of people feel negatively about a product recall. Saut
            tells you that negative sentiment is accelerating at 4x the normal rate, concentrated in three specific
            geographies, and that the polarization pattern matches a class of events that historically escalate into
            sustained backlash within 48 hours.
          </p>

          <p>
            This distinction matters. Static sentiment is a snapshot. Sentiment velocity is a trajectory. Snapshots
            tell you where things are. Trajectories tell you where things are going, how fast, and whether the
            pattern is unusual. For institutions that need to make decisions during live events, the trajectory is
            almost always more valuable than the snapshot.
          </p>

          <p>
            Saut models this through time-series analysis of classified social signals, producing trend curves that
            show how each position in a debate gains or loses momentum over time. These curves are driven by real
            data: timestamped social posts, classified sources, and structured votes, not synthetic projections.
          </p>
        </div>

        {/* Market Context */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">Market Context</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary mb-16">
          <p>
            Saut integrates with prediction market data from{' '}
            <Link href="https://kalshi.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Kalshi</Link> and{' '}
            <Link href="https://polymarket.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Polymarket</Link> to
            benchmark public sentiment against market-implied probabilities.
          </p>

          <p>
            When Saut shows 65% sentiment in one direction and the prediction market prices the same outcome at 58%,
            that divergence is itself a signal. It tells you where the crowd and the market disagree, and how fast
            that gap is closing or widening. Historically, rapid convergence between crowd sentiment and market
            pricing has preceded significant moves in both.
          </p>

          <p>
            Country-level context is provided through geographic tagging powered by{' '}
            <Link href="https://restcountries.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">REST Countries</Link>,
            enabling analysis of how the same event generates different reactions across borders. A trade policy
            announcement may be welcomed in one country and protested in another. An earnings miss may trigger
            panic in one market and indifference in another. Saut surfaces these divergences automatically and
            presents them alongside the core sentiment data.
          </p>
        </div>

        {/* For Newsrooms */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">For Newsrooms</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary mb-16">
          <p>
            For digital newsrooms, Saut functions as a live reaction radar. It surfaces whether backlash is forming,
            whether polarization is widening, or whether audience engagement is accelerating unusually fast. Editors
            can see, in real time, whether a story is generating consensus or division, and how that trajectory
            compares to similar stories in the past.
          </p>

          <p>
            This is not about predicting what will happen. It is about measuring what is happening, faster and more
            precisely than any existing tool. When a political announcement generates three times the normal reaction
            velocity within its first hour, that is a signal. When sentiment on a corporate earnings call reverses
            direction within 30 minutes of the Q&A session, that is a signal. Saut captures these signals and
            structures them for editorial decision-making.
          </p>

          <p>
            Embeddable widgets and API access allow newsrooms to integrate Saut's sentiment data directly into
            their editorial workflows, live blogs, and audience-facing coverage. The goal is not to replace
            journalistic judgment but to give editors better instruments for reading the room at speed.
          </p>
        </div>

        {/* For Enterprises & Institutions */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">For Enterprises and Institutions</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary mb-16">
          <p>
            For enterprises, Saut provides early-warning insights around{' '}
            <Link href="https://en.wikipedia.org/wiki/Earnings_call" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">earnings calls</Link>,
            product launches, executive communications, and crisis events. It highlights acceleration and deviation
            patterns rather than static sentiment percentages.
          </p>

          <p>
            A company does not need to know that 62% of people feel negatively about a recall. It needs to know
            that negative sentiment is accelerating at 4x the normal rate, concentrated in three specific
            geographies, and showing a polarization pattern that historically precedes sustained backlash. That is
            what Saut measures.
          </p>

          <p>
            In longer-term governance contexts, particularly in fragile or reforming economies, Saut can support
            transparent public confidence monitoring by tracking macro-level sentiment velocity around structural
            issues such as{' '}
            <Link href="https://en.wikipedia.org/wiki/Financial_regulation" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">financial reform</Link>,{' '}
            <Link href="https://en.wikipedia.org/wiki/Institutional_trust" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">institutional trust</Link>,
            or infrastructure investment. It offers early signals of escalating dissatisfaction without relying
            solely on slow-cycle surveys or{' '}
            <Link href="https://en.wikipedia.org/wiki/Focus_group" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">focus groups</Link>.
          </p>
        </div>

        {/* What Saut Is Not */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">What Saut Is Not</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary mb-16">
          <p>
            Saut is not a social media dashboard. It is not a survey tool. It is not an opinion aggregator. It does
            not claim to represent what "the public thinks." It does not attempt to replace the work
            of <Link href="https://en.wikipedia.org/wiki/Psephology" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">pollsters</Link>,{' '}
            <Link href="https://en.wikipedia.org/wiki/Demography" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">demographers</Link>,
            or political scientists. Rather than attempting to replace traditional polling or claim demographic
            representativeness, Saut focuses on high-frequency reaction modeling.
          </p>

          <p>
            Saut measures reaction velocity. It tells you how fast sentiment is moving, in what direction, with
            what intensity, and whether that movement is unusual. The core differentiator is the modeling layer
            itself: signal fusion, anomaly detection, and trust calibration that convert fragmented, noisy reactions
            into structured velocity intelligence designed for environments where speed, pattern recognition, and
            directional momentum matter more than isolated opinion snapshots.
          </p>
        </div>

        {/* The Vision */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">The Vision</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            We are building the foundational layer for how institutions understand public reaction.
          </p>

          <p>
            Not through louder signals, but through better ones. Not through more data, but through faster, more
            structured data. Not through claiming to know what people think, but through measuring how quickly and
            intensely they respond to the world as it changes.
          </p>

          <p>
            The companies, governments, and institutions that will navigate the next decade successfully are the
            ones that can read the room in real time. Saut is how they do it.
          </p>

          <p className="text-text font-medium">
            Saut is based in New York.
          </p>
        </div>

      </main>
    </div>
  )
}
