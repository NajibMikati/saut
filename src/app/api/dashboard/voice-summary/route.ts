import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import { claudeText, parseClaudeJson } from '@/lib/anthropic'

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { text, topic, stance, platform } = await req.json()
    if (!text) return NextResponse.json({ error: 'text required' }, { status: 400 })

    const system = `You dissect public voices from social media. Given a post, explain what the person is really saying in 1-2 clear sentences. Then give a short classification tag (2-4 words).

Rules:
- Write in third person ("This person believes...", "The author argues...")
- Be analytical and precise — extract the core argument
- If the text is in Arabic, still write the summary in English
- The tag should capture the emotional/ideological position (e.g., "Anti-establishment anger", "Cautious optimism", "Diaspora frustration", "Economic anxiety", "Reform advocate")

Return JSON: { "summary": "...", "tag": "..." }
Output only the JSON. No prose. No markdown fences.`

    const user = `Platform: ${platform || 'unknown'}
Poll topic: ${topic || 'general'}
Detected stance: ${stance || 'unknown'}
Post text: "${text}"`

    const raw = await claudeText(user, {
      model: 'claude-haiku-4-5-20251001',
      max_tokens: 256,
      temperature: 0.3,
      system,
    })
    const parsed = parseClaudeJson<{ summary?: string; tag?: string }>(raw)
    return NextResponse.json(parsed)
  } catch (e) {
    console.error('[voice-summary]', e)
    return NextResponse.json({ summary: null, tag: null })
  }
}
