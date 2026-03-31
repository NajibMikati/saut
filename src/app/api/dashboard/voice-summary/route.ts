import { NextRequest, NextResponse } from 'next/server'
import { auth } from '@clerk/nextjs/server'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

export async function POST(req: NextRequest) {
  try {
    const { userId } = await auth()
    if (!userId) return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })

    const { text, topic, stance, platform } = await req.json()
    if (!text) return NextResponse.json({ error: 'text required' }, { status: 400 })

    const res = await openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.3,
      max_tokens: 200,
      response_format: { type: 'json_object' },
      messages: [
        {
          role: 'system',
          content: `You dissect public voices from social media. Given a post, explain what the person is really saying in 1-2 clear sentences. Then give a short classification tag (2-4 words).

Rules:
- Write in third person ("This person believes...", "The author argues...")
- Be analytical and precise — extract the core argument
- If the text is in Arabic, still write the summary in English
- The tag should capture the emotional/ideological position (e.g., "Anti-establishment anger", "Cautious optimism", "Diaspora frustration", "Economic anxiety", "Reform advocate")

Return JSON: { "summary": "...", "tag": "..." }`,
        },
        {
          role: 'user',
          content: `Platform: ${platform || 'unknown'}
Poll topic: ${topic || 'general'}
Detected stance: ${stance || 'unknown'}
Post text: "${text}"`,
        },
      ],
    })

    const parsed = JSON.parse(res.choices[0]?.message?.content ?? '{}')
    return NextResponse.json(parsed)
  } catch (e) {
    console.error('[voice-summary]', e)
    return NextResponse.json({ summary: null, tag: null })
  }
}
