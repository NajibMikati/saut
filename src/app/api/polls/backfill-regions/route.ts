import { NextRequest, NextResponse } from 'next/server'
import { createServiceClient } from '@/lib/supabase/server'

const REGION_HINTS: [RegExp, string][] = [
  [/\b(Trump|US |USA|American|Congress|Senate|FBI|Pentagon|White House|DOGE|FEMA|tariff|IRS|Supreme Court|CDC|GOP|Democrat|Republican|USAID|Mexico border|ICE|Elon Musk|SpaceX|Tesla|California|Florida|Texas|New York)\b/i, 'North America'],
  [/\b(EU |Brexit|NHS|UK |Britain|British|France|Germany|Macron|Scholz|Starmer|NATO|Euro|ECB|Ursula|Hungary|Poland|Ukraine|Zelensky|Italy|Spain|Sweden|Orbán|Orban)\b/i, 'Europe'],
  [/\b(Iran|Iraq|Israel|Palestine|Gaza|Lebanon|Saudi|UAE|Syria|Yemen|Hamas|Hezbollah|Netanyahu|Qatar|Egypt|Turkey|Erdogan|Arab|OPEC|Libya|Houthi)\b/i, 'Middle East'],
  [/\b(China|Xi Jinping|India|Modi|Japan|Korea|ASEAN|TikTok|Huawei|Alibaba|Taiwan|Pakistan|UNHRC|Bangladesh|Singapore|Hong Kong|Lai |Myanmar|Philippines|Ambani|Adani)\b/i, 'Asia'],
  [/\b(Nigeria|Kenya|South Africa|Ethiopia|Africa|Sahel|AU |Kagame|Congo|Sudan|Somalia|Ghana|Sahara)\b/i, 'Africa'],
  [/\b(Brazil|Lula|Bolsonaro|Argentina|Milei|Colombia|Venezuela|Maduro|Chile|Peru|Latin America)\b/i, 'South America'],
]

function guessRegion(topic: string): string {
  for (const [pattern, region] of REGION_HINTS) {
    if (pattern.test(topic)) return region
  }
  return 'Global'
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  const supabase = createServiceClient()
  const { data: polls, error } = await supabase.from('polls').select('id, topic')
  if (error) return NextResponse.json({ error: error.message }, { status: 500 })

  const updates: { id: string; topic: string; region: string }[] = []
  for (const poll of (polls ?? []) as { id: string; topic: string }[]) {
    const region = guessRegion(poll.topic)
    updates.push({ id: poll.id, topic: poll.topic, region })
  }

  let succeeded = 0
  for (const u of updates) {
    const { error: upErr } = await supabase.from('polls').update({ region: u.region }).eq('id', u.id)
    if (!upErr) succeeded++
  }

  return NextResponse.json({
    success: true,
    total: updates.length,
    succeeded,
    regions: updates.map((u) => ({ id: u.id, topic: u.topic.slice(0, 60), region: u.region })),
  })
}
