import Link from 'next/link'
import { Logo } from '@/components/layout/Logo'

export const metadata = {
  title: 'About — Saut',
  description: 'Saut is sentiment velocity infrastructure for institutions that need to understand public reaction in real time.',
}

export default function AboutPage(): React.ReactElement {
  return (
    <div className="bg-bg min-h-screen">
      {/* Nav */}
      <header className="border-b border-border">
        <div className="mx-auto max-w-[720px] px-6 py-4 flex items-center justify-between">
          <Link href="/">
            <Logo variant="full" />
          </Link>
          <Link href="/" className="text-[13px] text-text-tertiary hover:text-text transition-colors">
            Back to Saut
          </Link>
        </div>
      </header>

      {/* Content */}
      <main className="mx-auto max-w-[720px] px-6 py-16 sm:py-24">
        <div className="space-y-8 text-[17px] leading-[1.75] text-text-secondary">
          <p>
            Public reaction is the most valuable signal most institutions never measure properly.
          </p>

          <p>
            When a headline breaks, when a policy is announced, when a company stumbles, millions of people respond
            within minutes. That response carries direction, intensity, and momentum. It tells you whether backlash
            is forming, whether consensus is emerging, whether sentiment is accelerating in ways that historical
            patterns cannot explain.
          </p>

          <p>
            None of this is captured by traditional polling. Polls are slow. They are expensive. They measure stated
            preferences under artificial conditions, days or weeks after the moment that mattered. By the time the
            data arrives, the story has moved.
          </p>

          <p>
            Saut exists because that gap is structural, not incidental.
          </p>

          <p>
            Saut is sentiment velocity infrastructure. It continuously ingests global headlines and high-velocity
            public discourse, detects emerging events, and models how quickly and intensely public reaction shifts as
            stories unfold. It does not attempt to replace demographic polling or claim statistical representativeness.
            It measures something different: the direction, acceleration, and intensity of sentiment during live news
            cycles when timing matters most.
          </p>

          <p>
            The platform operates on two layers. A passive extraction layer aggregates engagement acceleration, topic
            spread, and sentiment momentum across public content streams. A structured reaction layer captures
            directional sentiment from voluntary participants through event-linked micro-polls. These signals are fused
            through a modeling layer that produces velocity curves, intensity distributions, polarization indicators,
            and anomaly alerts when reaction patterns deviate from historical baselines.
          </p>

          <p>
            For newsrooms, Saut functions as a live reaction radar. It surfaces whether polarization is widening,
            whether audience engagement is accelerating unusually fast, or whether backlash is forming before it becomes
            visible in conventional metrics. For enterprises and institutions, it provides early-warning signals around
            earnings calls, product launches, executive communications, and crisis events by highlighting acceleration
            and deviation patterns rather than static sentiment percentages.
          </p>

          <p>
            In governance contexts, particularly in fragile or reforming economies, Saut can support transparent public
            confidence monitoring by tracking macro-level sentiment velocity around structural issues such as financial
            reform or institutional trust. It offers early signals of escalating dissatisfaction without relying solely
            on slow-cycle surveys.
          </p>

          <p>
            Saut is not a social media dashboard. It is not a survey tool. It is not an opinion aggregator. It is
            infrastructure for understanding how the public reacts to the world in real time, built for environments
            where speed, pattern recognition, and directional momentum matter more than isolated opinion snapshots.
          </p>

          <p className="text-text">
            We are building the foundational layer for how institutions understand public reaction. Not through
            louder signals, but through better ones.
          </p>
        </div>

        {/* Footer */}
        <div className="mt-20 pt-8 border-t border-border">
          <div className="flex items-center justify-between">
            <span className="text-[13px] text-text-tertiary">&copy; {new Date().getFullYear()} Saut</span>
            <div className="flex items-center gap-4">
              <Link href="/enterprise" className="text-[13px] text-text-tertiary hover:text-text transition-colors">Enterprise</Link>
              <Link href="/" className="text-[13px] text-text-tertiary hover:text-text transition-colors">Explore</Link>
            </div>
          </div>
        </div>
      </main>
    </div>
  )
}
