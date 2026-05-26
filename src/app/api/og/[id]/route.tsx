import { ImageResponse } from 'next/og'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'edge'

const STANCE_COLORS: Record<string, string> = {
  Supportive: '#10B981',
  Critical: '#EF4444',
  Neutral: '#6B7280',
  Divided: '#F59E0B',
}

const FALLBACK_STANCE_COLOR = '#10B981'

function getSupabase() {
  return createClient(process.env.NEXT_PUBLIC_SUPABASE_URL!, process.env.SUPABASE_SERVICE_ROLE_KEY!)
}

async function loadFont(weight: number): Promise<ArrayBuffer> {
  const url = `https://cdn.jsdelivr.net/fontsource/fonts/inter@latest/latin-${weight}-normal.woff`
  return fetch(url).then(r => r.arrayBuffer())
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params
  const sb = getSupabase()

  const origin = new URL(req.url).origin
  const [{ data: poll }, font500, font600, font700, logoRes] = await Promise.all([
    sb.from('polls').select('topic,category').eq('id', id).single(),
    loadFont(500),
    loadFont(600),
    loadFont(700),
    fetch(`${origin}/og-assets/logo-black@4x.png`),
  ])
  if (!poll) return new Response('Not found', { status: 404 })

  const logoBuf = await logoRes.arrayBuffer()
  const logoBase64 = `data:image/png;base64,${Buffer.from(logoBuf).toString('base64')}`

  const { data: options } = await sb
    .from('poll_options')
    .select('name,percentage')
    .eq('poll_id', id)
    .order('percentage', { ascending: false })

  const leading = options?.[0]
  const stanceLabel = leading?.name ?? ''
  const stanceColor = STANCE_COLORS[stanceLabel] ?? FALLBACK_STANCE_COLOR
  const pctNum = Math.round(leading?.percentage ?? 0)

  const { count: voiceCount } = await sb
    .from('poll_voices')
    .select('id', { count: 'exact', head: true })
    .eq('poll_id', id)

  const voicesText = voiceCount && voiceCount > 0
    ? `${voiceCount.toLocaleString('en-US')} voices analyzed`
    : 'Awaiting voices'

  const topic = poll.topic ?? ''
  const topicLen = topic.length
  const questionFontSize = topicLen > 110 ? 88 : topicLen > 80 ? 104 : topicLen > 56 ? 116 : 128

  return new ImageResponse(
    (
      <div
        style={{
          width: '100%',
          height: '100%',
          display: 'flex',
          flexDirection: 'column',
          backgroundColor: '#FAFAF9',
          padding: '160px',
          fontFamily: 'Inter',
        }}
      >
        {/* Header: logo left, category right */}
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            height: 100,
          }}
        >
          {/* eslint-disable-next-line @next/next/no-img-element */}
          <img src={logoBase64} width={232} height={100} alt="" style={{ display: 'block' }} />
          <span
            style={{
              fontSize: 28,
              fontWeight: 500,
              color: '#71717A',
              letterSpacing: '-0.005em',
            }}
          >
            {poll.category ?? ''}
          </span>
        </div>

        {/* Question — sits in the upper portion of the card */}
        <div style={{ display: 'flex', marginTop: 200, maxWidth: 2080 }}>
          <span
            style={{
              fontSize: questionFontSize,
              fontWeight: 700,
              color: '#0A0A0A',
              letterSpacing: '-0.026em',
              lineHeight: 1.08,
            }}
          >
            {topic}
          </span>
        </div>

        {/* Spacer pushes the stat block to the bottom */}
        <div style={{ display: 'flex', flex: 1 }} />

        {/* Stat block: number + muted % + stance accent */}
        <div style={{ display: 'flex', flexDirection: 'column' }}>
          <div style={{ display: 'flex', alignItems: 'baseline' }}>
            <span
              style={{
                fontSize: 128,
                fontWeight: 700,
                color: '#0A0A0A',
                letterSpacing: '-0.028em',
                fontVariantNumeric: 'tabular-nums',
                lineHeight: 1,
              }}
            >
              {pctNum}
            </span>
            <span
              style={{
                fontSize: 80,
                fontWeight: 600,
                color: '#A1A1AA',
                letterSpacing: '-0.015em',
                marginLeft: 4,
                lineHeight: 1,
              }}
            >
              %
            </span>
          </div>

          <span
            style={{
              fontSize: 44,
              fontWeight: 500,
              color: stanceColor,
              letterSpacing: '-0.013em',
              marginTop: 28,
            }}
          >
            {stanceLabel}
          </span>

          <span
            style={{
              fontSize: 28,
              fontWeight: 500,
              color: '#71717A',
              letterSpacing: '-0.005em',
              marginTop: 56,
              fontVariantNumeric: 'tabular-nums',
            }}
          >
            {voicesText}
          </span>
        </div>
      </div>
    ),
    {
      width: 2400,
      height: 1260,
      fonts: [
        { name: 'Inter', data: font500, style: 'normal' as const, weight: 500 },
        { name: 'Inter', data: font600, style: 'normal' as const, weight: 600 },
        { name: 'Inter', data: font700, style: 'normal' as const, weight: 700 },
      ],
    },
  )
}
