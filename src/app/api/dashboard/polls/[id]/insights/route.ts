import { auth } from '@clerk/nextjs/server'
import { getPollDetail } from '@/lib/dashboard/queries'
import OpenAI from 'openai'

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY! })

interface AIInsightsResult {
  brief: string
  themes: { name: string; count: number; description: string; sentiment: string }[]
  quotes: { idx: number; reason: string }[]
  risk_assessment: string
  arabic_vs_english: string
}

export async function GET(req: Request, { params }: { params: Promise<{ id: string }> }) {
  const { userId } = await auth()
  if (!userId) return Response.json({ error: 'Unauthorized' }, { status: 401 })

  const { id } = await params
  const data = await getPollDetail(id)
  if (!data.poll) return Response.json({ error: 'Not found' }, { status: 404 })

  const voices = data.voices
  const options = data.options
  const topic = data.poll.topic

  const voiceTexts = voices.slice(0, 60).map((v, i) =>
    `[${i}] @${v.author} (${v.stance}): ${v.text.slice(0, 300)}`
  ).join('\n\n')

  const optionNames = options.map((o: { name: string; percentage: number }) =>
    `${o.name} (${o.percentage}%)`
  ).join(', ')

  const [insightsResp, summariesResp] = await Promise.all([
    openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.3,
      messages: [{
        role: 'system',
        content: `You are a senior intelligence analyst at a Lebanese government ministry. You write precise, insightful briefs about public opinion.

Analyze these ${voices.length} social media voices about: "${topic}"
Current poll options: ${optionNames}

Return JSON with this exact structure:
{
  "brief": "A 3-4 paragraph intelligence brief. Write like a seasoned analyst — identify the dominant narrative, counter-narratives, emotional drivers, and what this means for policy. Reference specific patterns you see. Be specific about Lebanon. No fluff.",
  "themes": [
    { "name": "Theme name", "count": number_of_voices_about_this, "description": "One sentence", "sentiment": "positive"|"negative"|"mixed" }
  ],
  "quotes": [
    { "idx": voice_index, "reason": "Why this quote matters — 10 words max" }
  ],
  "risk_assessment": "One paragraph: what are the risks if this sentiment trend continues? What should policymakers watch for? Be concrete.",
  "arabic_vs_english": "Compare Arabic and English voices — are they aligned or divergent? Note any unique themes that appear only in one language."
}

Return 3-5 themes, 3 quotes. Be brutally honest and specific.`
      }, {
        role: 'user',
        content: voiceTexts
      }],
      response_format: { type: 'json_object' },
    }),

    openai.chat.completions.create({
      model: 'gpt-4o-mini',
      temperature: 0.1,
      messages: [{
        role: 'system',
        content: `For each social media voice about "${topic}", write a ONE-LINE summary (max 15 words) that captures their core argument, and assign a classification tag.

Tags should be specific and descriptive, like: "Anti-establishment", "Pro-reform", "Diaspora perspective", "Economic anxiety", "Sectarian concern", "Youth frustration", "Pragmatist", "Institutional trust", "Foreign policy hawk", "Social justice advocate".

Return JSON: { "summaries": [ { "idx": number, "summary": "...", "tag": "..." } ] }

Voices may be in Arabic or English — handle both. Be precise, not generic.`
      }, {
        role: 'user',
        content: voiceTexts
      }],
      response_format: { type: 'json_object' },
    }),
  ])

  let insights: AIInsightsResult = { brief: '', themes: [], quotes: [], risk_assessment: '', arabic_vs_english: '' }
  try {
    const raw = insightsResp.choices[0]?.message?.content
    if (raw) insights = JSON.parse(raw)
  } catch { /* fallback */ }

  let summaries: { idx: number; summary: string; tag: string }[] = []
  try {
    const raw = summariesResp.choices[0]?.message?.content
    if (raw) {
      const parsed = JSON.parse(raw)
      summaries = parsed.summaries || []
    }
  } catch { /* fallback */ }

  return Response.json({ insights, summaries })
}
