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

      <main className="mx-auto max-w-[680px] px-6 pt-16 pb-24">
        <h1 className="text-[36px] sm:text-[44px] font-bold tracking-tight leading-tight text-text mb-12">
          About Saut
        </h1>

        <div className="space-y-6 text-[16px] sm:text-[17px] leading-[1.8] text-text-secondary">
          <p>
            Every day, millions of people react to the world in real time. A policy is announced, a company stumbles,
            a headline breaks. Within minutes, public sentiment begins to move. That movement carries direction. It
            carries intensity. It carries momentum. And almost none of it is captured properly.
          </p>

          <p>
            Traditional <Link href="https://en.wikipedia.org/wiki/Opinion_poll" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">polling</Link> was
            built for a slower world. It measures stated preferences under controlled conditions, days or weeks after
            the moment that mattered. By the time the results arrive, the story has moved. The reaction has already
            shaped the outcome. The data is stale before it is published.
          </p>

          <p>
            This is not a technology problem. It is a structural one. The gap between when public sentiment shifts and
            when institutions can measure it has existed for decades. It has only widened as the speed of information
            has accelerated.
          </p>

          <p>
            Saut exists to close that gap.
          </p>

          <p>
            Saut is sentiment velocity infrastructure. It continuously ingests global headlines and high-velocity public
            discourse, detects emerging events, and models how quickly and intensely public reaction shifts as stories
            unfold. It does not attempt to replace <Link href="https://en.wikipedia.org/wiki/Demographic_analysis" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">demographic polling</Link> or
            claim statistical representativeness. It measures something different: the direction, acceleration, and
            intensity of sentiment during live news cycles when timing matters most.
          </p>

          <h2 className="text-[24px] sm:text-[28px] font-bold text-text pt-8">How it works</h2>

          <p>
            The platform operates on two layers.
          </p>

          <p>
            The first is a passive extraction layer. It aggregates engagement acceleration, topic spread, and
            sentiment momentum across public content streams, including <Link href="https://x.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">X</Link>,{' '}
            <Link href="https://reddit.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Reddit</Link>,{' '}
            online forums, and news outlets from sources
            like <Link href="https://newsdata.io" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">NewsData</Link>,{' '}
            <Link href="https://worldnewsapi.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">WorldNewsAPI</Link>,{' '}
            and <Link href="https://news.google.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Google News</Link>.
            This layer listens. It watches for velocity, not volume. A story with 200 comments in 10 minutes matters
            more than a story with 10,000 comments over a week.
          </p>

          <p>
            The second is a structured reaction layer. When an event crosses the engagement threshold, Saut generates
            an event-linked micro-poll that captures directional sentiment alongside conviction intensity from
            voluntary participants. These are not opinion surveys. They are real-time reaction instruments, designed
            to measure which way sentiment is moving and how fast.
          </p>

          <p>
            These signals are fused through a modeling layer that produces{' '}
            <Link href="https://en.wikipedia.org/wiki/Velocity" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">velocity curves</Link>,
            intensity distributions, polarization spread indicators, and anomaly alerts when reaction patterns deviate
            from historical baselines. The output includes confidence scores that reflect signal stability and noise
            levels, so consumers of the data know how much to trust it at any given moment.
          </p>

          <h2 className="text-[24px] sm:text-[28px] font-bold text-text pt-8">What Saut does for newsrooms</h2>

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
            direction within 30 minutes of the Q&A, that is a signal. Saut captures these signals and structures them
            for decision-making.
          </p>

          <h2 className="text-[24px] sm:text-[28px] font-bold text-text pt-8">What Saut does for institutions</h2>

          <p>
            For enterprises, Saut provides early-warning signals around{' '}
            <Link href="https://en.wikipedia.org/wiki/Earnings_call" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">earnings calls</Link>,
            product launches, executive communications, and crisis events. It highlights acceleration and deviation
            patterns rather than static sentiment percentages. A company does not need to know that 62% of people
            feel negatively about a recall. It needs to know that negative sentiment is accelerating at 4x the normal
            rate and concentrated in three specific geographies. That is what Saut measures.
          </p>

          <p>
            In longer-term governance contexts, particularly in fragile or reforming economies, Saut can support
            transparent public confidence monitoring by tracking macro-level sentiment velocity around structural
            issues such as financial reform, institutional trust, or infrastructure investment. It offers early signals
            of escalating dissatisfaction without relying solely on slow-cycle surveys or{' '}
            <Link href="https://en.wikipedia.org/wiki/Focus_group" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">focus groups</Link>.
          </p>

          <h2 className="text-[24px] sm:text-[28px] font-bold text-text pt-8">Market context</h2>

          <p>
            Saut integrates with prediction market data from platforms
            like <Link href="https://kalshi.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Kalshi</Link> and{' '}
            <Link href="https://polymarket.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">Polymarket</Link> to
            benchmark public sentiment against market-implied probabilities. When Saut shows 65% sentiment in one
            direction and the prediction market shows 58%, that divergence is itself a signal. It tells you where
            the crowd and the market disagree, and how fast that gap is closing or widening.
          </p>

          <p>
            Country-level context is provided through geographic tagging powered by{' '}
            <Link href="https://restcountries.com" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">REST Countries</Link>,
            enabling analysis of how the same event generates different reactions across borders. A trade policy
            announcement may be welcomed in one country and protested in another. Saut surfaces these divergences
            automatically.
          </p>

          <h2 className="text-[24px] sm:text-[28px] font-bold text-text pt-8">What Saut is not</h2>

          <p>
            Saut is not a social media dashboard. It is not a survey tool. It is not an opinion aggregator. It does
            not claim to represent what "the public thinks." It does not attempt to replace the work
            of <Link href="https://en.wikipedia.org/wiki/Psephology" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">pollsters</Link>,{' '}
            <Link href="https://en.wikipedia.org/wiki/Demography" target="_blank" className="text-text underline underline-offset-2 decoration-text/30 hover:decoration-text transition-colors">demographers</Link>,
            or political scientists.
          </p>

          <p>
            Saut measures reaction velocity. It tells you how fast sentiment is moving, in what direction, with what
            intensity, and whether that movement is unusual. It is infrastructure for understanding how the public
            reacts to the world in real time, built for environments where speed, pattern recognition, and directional
            momentum matter more than isolated opinion snapshots.
          </p>

          <h2 className="text-[24px] sm:text-[28px] font-bold text-text pt-8">The vision</h2>

          <p>
            We are building the foundational layer for how institutions understand public reaction. Not through louder
            signals, but through better ones. Not through more data, but through faster, more structured data. Not
            through claiming to know what people think, but through measuring how quickly and intensely they respond
            to the world as it changes.
          </p>

          <p>
            The companies and institutions that will navigate the next decade successfully are the ones that can read
            the room in real time. Saut is how they do it.
          </p>

          <p>
            Saut is based in New York.
          </p>
        </div>
      </main>
    </div>
  )
}
