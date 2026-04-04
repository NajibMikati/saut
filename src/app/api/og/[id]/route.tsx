import { ImageResponse } from 'next/og'
import { createClient } from '@supabase/supabase-js'

export const runtime = 'edge'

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
  const [{ data: poll }, font400, font500, font600, font700, font800, templateRes] = await Promise.all([
    sb.from('polls').select('topic,category').eq('id', id).single(),
    loadFont(400),
    loadFont(500),
    loadFont(600),
    loadFont(700),
    loadFont(800),
    fetch(`${origin}/og-template.png`),
  ])
  if (!poll) return new Response('Not found', { status: 404 })

  const templateBuf = await templateRes.arrayBuffer()
  const templateBase64 = `data:image/png;base64,${Buffer.from(templateBuf).toString('base64')}`

  const { data: options } = await sb.from('poll_options').select('name,percentage').eq('poll_id', id).order('percentage', { ascending: false })
  const leading = options?.[0]

  const { data: voices } = await sb.from('poll_voices').select('platform').eq('poll_id', id)
  const voiceCount = voices?.length ?? 0
  const platforms = [...new Set((voices ?? []).map(v => v.platform?.toLowerCase()))]
    .filter(Boolean)
    .map(p => p === 'x' ? 'X' : p === 'reddit' ? 'Reddit' : p === 'hackernews' ? 'HN' : p === 'youtube' ? 'YouTube' : p)
    .slice(0, 3)
  const platformStr = platforms.length ? platforms.join(', ') : 'social media'

  const url = new URL(req.url)
  const stance = url.searchParams.get('stance')

  const questionLen = poll.topic.length
  const fontSize = questionLen > 90 ? 30 : questionLen > 70 ? 36 : questionLen > 50 ? 42 : 48
  const pctNum = leading?.percentage ?? 0
  const pctFontSize = 64
  const pctSymbolSize = Math.round(pctFontSize * 0.6)

  return new ImageResponse(
    (
      <div style={{
        display: 'flex', width: '100%', height: '100%', position: 'relative',
        fontFamily: 'Inter',
      }}>
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src={templateBase64}
          width={1200}
          height={630}
          alt=""
          style={{ position: 'absolute', top: 0, left: 0, width: 1200, height: 630 }}
        />

        <div style={{
          display: 'flex', flexDirection: 'column', width: '100%', height: '100%',
          padding: '104px 64px 44px 64px', position: 'relative',
        }}>
          {/* Category */}
          <span style={{
            fontSize: 11, fontWeight: 600, color: '#71717A',
            textTransform: 'uppercase', letterSpacing: '0.12em',
            marginBottom: '18px',
          }}>
            {poll.category}
          </span>

          {/* Poll question — sits in upper portion */}
          <span style={{
            fontSize, fontWeight: 700, color: '#111827',
            lineHeight: 1.15, letterSpacing: '-0.02em',
            maxWidth: '88%',
          }}>
            {poll.topic}
          </span>

          {/* Breathing room — pushes data to bottom */}
          <div style={{ display: 'flex', flex: 1 }} />

          {/* Bottom data bar */}
          {leading && (
            <div style={{
              display: 'flex', alignItems: 'flex-end', justifyContent: 'space-between',
            }}>
              {/* Left: percentage + stance */}
              <div style={{ display: 'flex', alignItems: 'flex-end', gap: '24px' }}>
                {/* Percentage — hero element */}
                <div style={{ display: 'flex', alignItems: 'baseline' }}>
                  <span style={{
                    fontSize: pctFontSize, fontWeight: 800, color: '#111827',
                    letterSpacing: '-0.03em', lineHeight: 1,
                  }}>
                    {pctNum}
                  </span>
                  <span style={{
                    fontSize: pctSymbolSize, fontWeight: 700, color: '#111827',
                    letterSpacing: '-0.02em', lineHeight: 1,
                  }}>
                    %
                  </span>
                </div>

                {/* Stance + bar */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: '6px', marginBottom: '6px' }}>
                  <span style={{
                    fontSize: 11, fontWeight: 600, color: '#A1A1AA',
                    textTransform: 'uppercase', letterSpacing: '0.1em',
                  }}>
                    Leading stance
                  </span>
                  <span style={{
                    fontSize: 17, fontWeight: 600, color: '#3F3F46',
                    letterSpacing: '-0.01em',
                  }}>
                    &ldquo;{leading.name}&rdquo;
                  </span>
                  <div style={{
                    display: 'flex', width: 180, height: 6, backgroundColor: '#E5E7EB',
                    borderRadius: 3, overflow: 'hidden',
                  }}>
                    <div style={{
                      width: `${pctNum}%`, height: '100%',
                      backgroundColor: '#111827', borderRadius: 3,
                    }} />
                  </div>
                </div>
              </div>

              {/* Right: CTA */}
              <span style={{ fontSize: 14, fontWeight: 500, color: '#71717A', marginBottom: '6px' }}>
                {stance ? `Voted: ${stance.replace(/-/g, ' ')}` : 'What do you think? →'}
              </span>
            </div>
          )}
        </div>
      </div>
    ),
    {
      width: 1200,
      height: 630,
      fonts: [
        { name: 'Inter', data: font400, style: 'normal' as const, weight: 400 },
        { name: 'Inter', data: font500, style: 'normal' as const, weight: 500 },
        { name: 'Inter', data: font600, style: 'normal' as const, weight: 600 },
        { name: 'Inter', data: font700, style: 'normal' as const, weight: 700 },
        { name: 'Inter', data: font800, style: 'normal' as const, weight: 800 },
      ],
    },
  )
}
