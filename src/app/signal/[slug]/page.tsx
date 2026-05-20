import type { Metadata } from 'next'
import { notFound } from 'next/navigation'
import Link from 'next/link'
import { MinimalNav } from '@/components/layout/MinimalNav'

interface Dispatch {
  slug: string
  tag: string
  title: string
  summary: string
  date: string
  readTime: string
  body: { type: 'p' | 'h2' | 'h3' | 'list' | 'quote'; content: string | string[] }[]
}

const DISPATCHES: Dispatch[] = [
  {
    slug: 'voice-extraction',
    tag: 'New',
    title: 'AI-powered voice extraction',
    summary: 'Automatically surface the most relevant voices from social conversations for every poll.',
    date: 'April 18, 2026',
    readTime: '4 min read',
    body: [
      { type: 'p', content: 'Until this release, every Saut poll was anchored to a fixed pipeline of platforms and a fixed query set. That made the system reliable, but it left a lot of the signal on the table — the most articulate voices on any given topic are rarely sitting where the algorithm expects them to be.' },
      { type: 'p', content: 'Voice Extraction is the first model in the Saut stack whose only job is to find the people whose opinions actually move a conversation. It reads every post the scrapers return, scores each one for substance, originality, and reach, and elevates the top decile into the poll feed before anything else is shown.' },
      { type: 'h2', content: 'What changed under the hood' },
      { type: 'p', content: 'We replaced the legacy keyword-density filter with a two-stage model. The first stage is a fast embedding classifier that drops the obvious noise — bots, ad copy, off-topic replies. The second stage is a tuned Claude pass that reads the remaining posts in context and assigns each one a stance, a confidence score, and an extracted quote that represents the post in roughly twenty words.' },
      { type: 'p', content: 'The extracted quote is what shows up in the Voices panel. It is never the full post; it is the most defensible single line from the post that a human briefing would actually use.' },
      { type: 'h2', content: 'What it means for users' },
      { type: 'list', content: [
        'Every poll now has a Voices tab populated within minutes of going live.',
        'You can sort voices by stance, platform, or recency without losing context.',
        'The original post is always one click away — Saut never paraphrases without attribution.',
      ] },
      { type: 'p', content: 'We are rolling this out to every workspace this week. Existing polls have already been backfilled — open any poll from the last 90 days and the Voices tab will reflect the new extraction.' },
    ],
  },
  {
    slug: 'regional-breakdowns',
    tag: 'Analytics',
    title: 'Regional sentiment breakdowns',
    summary: 'View sentiment data sliced by geographic region with real-time map visualizations.',
    date: 'April 4, 2026',
    readTime: '3 min read',
    body: [
      { type: 'p', content: 'A single national number for sentiment is rarely useful. A poll on energy policy looks one way in Texas and the opposite way in Massachusetts; a poll on EU defense reads differently in Warsaw than it does in Lisbon. The point of Saut has always been to surface the actual shape of opinion, and a flat percentage gets in the way of that.' },
      { type: 'p', content: 'Regional Breakdowns are now available on every poll in the workspace dashboard. The map renders in real time as new voices come in, and every cell on the map is linked back to the underlying voices so a user can drill from a colored region down to the specific posts that drove the reading.' },
      { type: 'h2', content: 'How we resolve location' },
      { type: 'p', content: 'Location is inferred from three sources, in order of confidence: explicit profile location, geotag metadata when present, and a lightweight inference pass on the post text itself. The text inference is conservative — if Saut cannot place a post in a country with high confidence, the post is excluded from the regional view and only counted in the global tally.' },
      { type: 'p', content: 'We never store inferred locations against individual voices. The map is rebuilt on every read from the raw post-level metadata, which means improvements to the inference pipeline propagate to all historical data automatically.' },
      { type: 'h2', content: 'Granularity' },
      { type: 'p', content: 'For US polls, the map resolves to state. For European polls, it resolves to country. Sub-national granularity for the EU is on the roadmap and will follow once we have a reliable cell-level inference baseline.' },
    ],
  },
  {
    slug: 'mcp',
    tag: 'Integrations',
    title: 'Saut MCP for developer tools',
    summary: 'Connect Saut to your existing tools with the Model Context Protocol server.',
    date: 'March 21, 2026',
    readTime: '5 min read',
    body: [
      { type: 'p', content: 'The Model Context Protocol is the emerging standard for letting models talk to external systems in a structured way. As of today, Saut is exposed as a first-class MCP server. Any tool that speaks MCP — Claude Desktop, Cursor, the Anthropic API, Zed, and a growing list of editors — can now query Saut directly without going through a brittle scraping layer.' },
      { type: 'h2', content: 'What you can do with it' },
      { type: 'list', content: [
        'Pull voices, sentiment, and trajectory data for any poll the workspace has access to.',
        'Create polls from inside the editor, with the model itself drafting the question.',
        'Subscribe to alert events and react to them in code, without writing a webhook handler.',
        'Run cohort comparisons across regions or platforms from a single tool call.',
      ] },
      { type: 'h2', content: 'Auth and scoping' },
      { type: 'p', content: 'Every MCP connection is scoped to a workspace API key. The key controls what the connected agent can read and what it can mutate, and every call is logged to the workspace audit trail. Revoking a key terminates every active MCP session that key was holding open within a few seconds.' },
      { type: 'h2', content: 'Get started' },
      { type: 'p', content: 'The connection URL and configuration snippets for every supported client live in the workspace settings under Integrations. The protocol itself is unversioned — Saut tracks the public MCP spec and will support breaking changes at the spec level, not at the client level.' },
    ],
  },
  {
    slug: 'velocity',
    tag: 'Core',
    title: 'Response velocity tracking',
    summary: 'Measure how fast public opinion shifts with real-time velocity metrics on every poll.',
    date: 'March 8, 2026',
    readTime: '4 min read',
    body: [
      { type: 'p', content: 'The most useful thing a sentiment platform can tell you is not what people think today. It is whether what they think today is different from what they thought yesterday, and by how much. That is the metric that lets a comms team get in front of a story instead of reacting to it.' },
      { type: 'p', content: 'Velocity is now a first-class metric on every poll. It is computed as the rate of change of net sentiment per hour, normalized against the poll\u2019s rolling baseline. A poll moving by less than the baseline is steady. A poll moving by more is a candidate for an alert.' },
      { type: 'h2', content: 'Where velocity shows up' },
      { type: 'list', content: [
        'On every poll card in the dashboard, as a small directional indicator next to the sentiment value.',
        'On the poll detail page, as a dedicated line on the trajectory chart.',
        'In the alert rule builder, as a trigger type that fires when velocity exceeds a user-defined threshold.',
      ] },
      { type: 'h2', content: 'Why it matters' },
      { type: 'p', content: 'A poll that is 60% supportive and stable is a settled question. A poll that is 60% supportive and accelerating downward is a story about to happen. Until now those two readings looked identical in the dashboard. They do not anymore.' },
      { type: 'p', content: 'Velocity is computed continuously and is available retroactively for every poll in the workspace. There is nothing to enable — open any active poll and the new metric is already there.' },
    ],
  },
]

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
    alternates: { canonical: `https://saut.app/signal/${slug}` },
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
        <Link
          href="/enterprise#signal"
          className="inline-flex items-center gap-1.5 text-[13px] text-text-secondary hover:text-text transition-colors no-underline mb-10"
        >
          <span aria-hidden>←</span> The Signal
        </Link>

        <div className="flex items-center gap-3 mb-5">
          <span
            className="text-[10px] font-semibold tracking-[0.08em] uppercase px-2 py-[3px] rounded border border-border text-text-secondary"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}
          >
            {item.tag}
          </span>
          <span
            className="text-[11px] text-text-secondary"
            style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}
          >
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
          <div className="text-[10px] font-semibold tracking-[0.08em] uppercase text-text-secondary mb-5"
               style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}>
            More dispatches
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-x-8 gap-y-6">
            {DISPATCHES.filter((d) => d.slug !== item.slug).slice(0, 2).map((d) => (
              <Link key={d.slug} href={`/signal/${d.slug}`} className="group no-underline">
                <div className="text-[11px] text-text-secondary mb-1"
                     style={{ fontFamily: 'ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, monospace' }}>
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
