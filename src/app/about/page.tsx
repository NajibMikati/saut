'use client'

import { useState } from 'react'
import { useRouter } from 'next/navigation'
import Link from 'next/link'
import { Navbar } from '@/components/layout/Navbar'

export default function AboutPage(): React.ReactElement {
  const router = useRouter()
  const [search, setSearch] = useState('')

  const linkClass =
    'text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors'

  return (
    <div className="bg-bg min-h-screen">
      <Navbar
        activeCategory=""
        onCategoryChange={(cat) => router.push(`/?category=${cat}`)}
        search={search}
        onSearchChange={setSearch}
      />

      <main className="mx-auto max-w-[780px] px-6 pt-14 pb-32">

        {/* ── About Saut ─────────────────────────────────── */}
        <h1 className="text-[38px] sm:text-[48px] font-bold tracking-tight leading-[1.1] text-text mb-8">
          About Saut
        </h1>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            Saut is a real-time sentiment intelligence platform that measures how quickly and intensely
            public opinion moves in response to the world. From{' '}
            <Link href="https://en.wikipedia.org/wiki/Tariff" target="_blank" className={linkClass}>tariff announcements</Link> to{' '}
            <Link href="https://en.wikipedia.org/wiki/Earnings_call" target="_blank" className={linkClass}>earnings calls</Link>, from{' '}
            <Link href="https://en.wikipedia.org/wiki/Ceasefire" target="_blank" className={linkClass}>ceasefire negotiations</Link> to{' '}
            <Link href="https://en.wikipedia.org/wiki/Central_bank" target="_blank" className={linkClass}>central bank decisions</Link>,
            Saut captures the direction, speed, and intensity of public reaction during the moments when it matters most.
          </p>

          <p>
            The name carries three layers of meaning. <strong className="text-text">SAUT</strong> stands for{' '}
            <strong className="text-text">S</strong>entiment <strong className="text-text">A</strong>nalysis in{' '}
            <strong className="text-text">U</strong>niversal <strong className="text-text">T</strong>ime,
            reflecting the platform&apos;s core purpose: measuring public reaction as it happens, globally, without delay.
            In English, it echoes &ldquo;sought&rdquo; &mdash; the act of searching for something that matters.
            And in Arabic, <span className="text-text font-medium">saut</span>{' '}
            (<span className="text-text font-medium" dir="rtl">صوت</span>) means &ldquo;voice,&rdquo; the most
            fundamental unit of public expression. All three meanings converge on the same idea: finding the signal in
            how people respond to the world.
          </p>

          <p>
            Saut&apos;s vision is to become the foundational infrastructure for how institutions, newsrooms, and
            enterprises understand public reaction. Not through surveys delivered days after the fact. Not through
            dashboards that count mentions without measuring momentum. Through structured, real-time intelligence that
            tells you not just what people think, but how fast that thinking is changing and whether the pattern is unusual.
          </p>
        </div>

        {/* ── Sentiment Polls ────────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">Sentiment Polls</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            Saut&apos;s Sentiment Polls give people the ability to register their position on the defining questions of
            the moment. Each poll is generated automatically from breaking news and trending public discourse, framed
            as a specific, opinion-worthy question with distinct answer positions. When you vote, you are not answering
            a survey. You are contributing a signal to a live model of public reaction.
          </p>

          <p>
            For example, if a government announces new tariffs and you believe they will backfire, you can register that
            position. If a company reports disappointing earnings and you think the market is overreacting, you can
            register that too. If a ceasefire collapses and you think one side is more responsible, your vote becomes
            part of a structured reaction signal that institutions can use alongside traditional analysis.
          </p>

          <p>
            Sentiment Polls have an important property: the distribution of votes over time reveals the velocity and
            direction of public opinion, not just a static snapshot. When 70% of early respondents hold one view and
            that number drops to 52% within four hours, the rate of change itself is a signal. When a position that
            was losing ground suddenly accelerates, that reversal carries information that a single percentage never could.
          </p>

          <p>
            Every poll is enriched with real public discourse from social media platforms and online forums, classified
            by stance and relevance, and presented alongside the voting data. The result is not a simple pie chart.
            It is a structured view of what people think, what they are saying, and how fast both are changing.
          </p>

          <p>
            We generate Sentiment Polls on a broad range of topics, including{' '}
            <Link href="https://en.wikipedia.org/wiki/Geopolitics" target="_blank" className={linkClass}>geopolitics</Link>,{' '}
            <Link href="https://en.wikipedia.org/wiki/Macroeconomics" target="_blank" className={linkClass}>economics</Link>,{' '}
            <Link href="https://en.wikipedia.org/wiki/Technology_policy" target="_blank" className={linkClass}>technology policy</Link>,{' '}
            <Link href="https://en.wikipedia.org/wiki/Climate_change" target="_blank" className={linkClass}>climate</Link>,{' '}
            corporate events, culture, and sports.
          </p>

          <p>
            <Link href="/" className={linkClass}>Explore live Sentiment Polls</Link>
          </p>
        </div>

        {/* ── How It Works ───────────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">How It Works</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            Saut operates on a dual-layer signal architecture designed to capture both passive and active indicators
            of public sentiment.
          </p>

          <p>
            The first layer is passive extraction. Saut continuously monitors social platforms, forums, and global
            news sources across multiple regions and languages. It does not simply count mentions. It measures
            engagement acceleration: how quickly discussion around a topic is growing, whether that growth is
            concentrated or distributed, and whether the reaction pattern is unusual relative to historical baselines
            for similar events. A story generating 200 comments in 10 minutes carries a different signal than one
            generating 10,000 comments over a week, even though the second number is larger. Saut is built to
            distinguish between the two.
          </p>

          <p>
            The second layer is structured reaction. When a topic crosses an engagement threshold, Saut generates a
            Sentiment Poll tied to the specific event. These polls capture directional opinion alongside conviction
            intensity from voluntary participants. They are designed to measure which way sentiment is moving and how
            fast, not to conduct a demographically representative survey. The two layers complement each other:
            passive signals tell you what the crowd is doing, active signals tell you what individuals believe and
            how strongly.
          </p>

          <p>
            Both layers feed into a modeling engine that produces sentiment velocity curves, polarization indicators,
            and anomaly alerts. Every data point is timestamped, classified by source and stance, and tagged with
            geographic context. Where available, Saut benchmarks sentiment data against prediction market prices to
            surface divergences between crowd opinion and market-implied probabilities.
          </p>

          <p>
            The output is structured intelligence, delivered in real time, designed for environments where the speed
            and direction of public reaction matters more than a single number.
          </p>
        </div>

        {/* ── Sentiment Velocity ─────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">Sentiment Velocity</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            The core concept behind Saut is sentiment velocity: the rate at which public opinion changes direction
            and intensity around a specific event.
          </p>

          <p>
            Most tools in this space tell you that 62% of people feel negatively about a product recall. Saut tells
            you that negative sentiment is accelerating at four times the normal rate, concentrated in three specific
            geographies, and showing a polarization pattern that historically precedes sustained backlash within 48
            hours. The first is a number. The second is actionable intelligence.
          </p>

          <p>
            Static sentiment is a snapshot. Sentiment velocity is a trajectory. Snapshots tell you where things are.
            Trajectories tell you where things are going, how fast, and whether the pattern is unusual. For any
            institution that needs to make decisions during live events &mdash; a newsroom covering a breaking story, a
            company managing a crisis, a government monitoring public confidence &mdash; the trajectory is almost
            always more valuable than the snapshot.
          </p>

          <p>
            Saut models velocity through time-series analysis of classified signals, producing trend curves that show
            how each position in a debate gains or loses momentum over hours and days. These curves are driven entirely
            by real data: timestamped social discourse, classified news sources, and structured votes. Nothing is
            synthetic. Nothing is projected. The curves reflect what actually happened, as it happened.
          </p>
        </div>

        {/* ── Use Cases ──────────────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">Use Cases</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            For digital newsrooms, Saut functions as a live reaction radar. It surfaces whether backlash is forming,
            whether polarization is widening, or whether engagement is accelerating at an unusual rate. Editors can
            see whether a story is generating consensus or division, and how that trajectory compares to similar stories
            in the past. The goal is not to replace journalistic judgment. It is to give editors better instruments for
            reading the room at speed.
          </p>

          <p>
            For enterprises and institutions, Saut provides early-warning insights around earnings calls, product
            launches, executive communications, and crisis events. A company does not need to know that people feel
            negatively about a recall. It needs to know that negative sentiment is accelerating faster than usual, in
            specific markets, with a pattern that precedes sustained reputational damage. That is what Saut measures.
          </p>

          <p>
            In longer-term governance contexts, particularly in{' '}
            <Link href="https://en.wikipedia.org/wiki/Fragile_state" target="_blank" className={linkClass}>fragile</Link> or{' '}
            reforming economies, Saut can support transparent public confidence monitoring. By tracking sentiment
            velocity around structural issues like financial reform, institutional trust, or infrastructure investment,
            it offers early signals of escalating dissatisfaction without relying on slow-cycle surveys or focus groups
            that capture opinion weeks after it has already shaped outcomes.
          </p>

          <p>
            For individual users, Saut provides a window into how the world is reacting to the events that matter to
            them. Every poll shows not just votes but real voices from real platforms, giving context to the numbers
            and making public discourse visible, structured, and navigable.
          </p>
        </div>

        {/* ── What Saut Is Not ───────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">What Saut Is Not</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            Saut is not a social media dashboard. It is not a survey tool. It is not an opinion aggregator. It does
            not claim to represent what &ldquo;the public thinks&rdquo; in any demographically complete sense.
          </p>

          <p>
            Saut does not attempt to replace the work of pollsters, demographers, or political scientists. Those
            disciplines are designed to answer different questions under different constraints. Saut is designed to
            answer one question that none of them are built to answer well: how fast is sentiment moving right now,
            in what direction, and is this pattern unusual?
          </p>

          <p>
            That is a narrow question. But for the people and institutions who need the answer, it is the most
            important one.
          </p>
        </div>

        {/* ── Origin ─────────────────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">Origin</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            Saut was born from a simple observation: every time a major event breaks, there is a window of hours or
            days where public reaction is moving faster than any institution can measure it. Policies are shaped by
            sentiment that no one has quantified. Markets move on reactions that no one has structured. Editorial
            decisions are made on gut feeling because the data does not exist yet.
          </p>

          <p>
            The gap is not new. Traditional polling has always been slow. But the speed at which information spreads
            has increased by orders of magnitude over the past decade, while the tools for measuring reaction to that
            information have barely changed. The distance between when the world reacts and when institutions can
            read the room has only grown wider.
          </p>

          <p>
            Saut was built to close that gap. Not by replacing existing tools, but by building a new one: real-time
            sentiment velocity infrastructure that captures the speed, direction, and intensity of public reaction
            during the moments when it matters most.
          </p>

          <p>
            The platform began with a focus on global news and public discourse, processing headlines and social
            signals from multiple continents in real time. Over time, it expanded to include structured reaction
            instruments, prediction market benchmarking, geographic context, and multi-platform voice aggregation.
            Each layer was added because the data demanded it. Each one makes the signal more complete.
          </p>
        </div>

        {/* ── Values ─────────────────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">Our Values</h2>

        <div className="space-y-10 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <div>
            <h3 className="text-[20px] font-bold text-text mb-2">Signal Over Noise</h3>
            <p>
              More data is not better data. We build systems that extract structured intelligence from chaos.
              Every feature we ship must make the signal clearer, not louder.
            </p>
          </div>

          <div>
            <h3 className="text-[20px] font-bold text-text mb-2">Velocity Over Volume</h3>
            <p>
              We measure how fast things are changing, not how big the pile is. A small shift at high speed
              carries more information than a large number sitting still.
            </p>
          </div>

          <div>
            <h3 className="text-[20px] font-bold text-text mb-2">Neutral by Design</h3>
            <p>
              Saut does not take sides. Every poll is framed to represent multiple positions fairly. Every voice
              is classified by stance, not filtered by opinion. The platform is infrastructure, not editorial.
            </p>
          </div>

          <div>
            <h3 className="text-[20px] font-bold text-text mb-2">Global by Default</h3>
            <p>
              Public reaction does not stop at borders. We monitor discourse across regions, languages, and
              platforms because the same event generates different reactions in different places. That divergence
              is itself a signal.
            </p>
          </div>

          <div>
            <h3 className="text-[20px] font-bold text-text mb-2">Build for Decades</h3>
            <p>
              We are not building a feature. We are building infrastructure. The decisions we make today should
              still make sense in ten years. That means choosing correctness over speed, reliability over novelty,
              and trust over growth.
            </p>
          </div>
        </div>

        {/* ── Vision ─────────────────────────────────────── */}
        <h2 className="text-[28px] sm:text-[32px] font-bold text-text mt-20 mb-6">The Vision</h2>

        <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
          <p>
            We believe that the ability to read public reaction in real time will become as fundamental to institutional
            decision-making as financial data is today. Not as a replacement for analysis, but as a raw input that
            analysis depends on.
          </p>

          <p>
            Today, institutions wait days or weeks to understand how the public is responding to their decisions.
            They rely on proxies: social media volume, anecdotal reporting, slow-cycle surveys. These tools were
            designed for a world where information moved at the speed of print. That world no longer exists.
          </p>

          <p>
            Saut is building the infrastructure for what comes next: a world where the speed of measurement matches the
            speed of reaction. Where a government can see, within hours of a policy announcement, not just whether
            people approve but how fast approval is growing or collapsing and in which regions. Where a company can
            detect a reputational crisis forming before it reaches the front page. Where a newsroom can quantify the
            room it is trying to read.
          </p>

          <p>
            This is not a prediction market. It is not a polling company. It is not a social listening tool.
            It is a new category of infrastructure, built from first principles, for the speed at which the world
            now operates.
          </p>

          <p className="text-text font-medium">
            Saut is based in New York.
          </p>
        </div>

        {/* ── Engage ─────────────────────────────────────── */}
        <div className="mt-20 pt-10 border-t border-border">
          <h2 className="text-[28px] sm:text-[32px] font-bold text-text mb-6">Engage with Saut</h2>

          <div className="space-y-5 text-[16px] sm:text-[17px] leading-[1.85] text-text-secondary">
            <p>
              For media inquiries, partnership opportunities, and institutional access, contact us
              at <Link href="mailto:info@saut.app" className={linkClass}>info@saut.app</Link>.
            </p>

            <p>
              You can also find us on{' '}
              <Link href="https://x.com" target="_blank" className={linkClass}>X (Twitter)</Link>.
            </p>
          </div>
        </div>

      </main>
    </div>
  )
}
