import { NextRequest, NextResponse } from 'next/server'
import { randomUUID } from 'crypto'
import OpenAI from 'openai'
import type { Poll, PollOption, PollCategory } from '@/types'
import { addPoll } from '@/lib/poll-store'

const VALID_CATEGORIES: PollCategory[] = [
  'Politics', 'Sports', 'Tech', 'Culture', 'Economics', 'Climate', 'Companies', 'Trending',
]

const openai = new OpenAI({ apiKey: process.env.OPENAI_API_KEY })

interface AiPollData {
  question: string
  options: string[]
  category: string
  summary: string
}

async function transformToPoll(headline: string, description?: string): Promise<AiPollData> {
  const prompt = `You are a poll editor for a social opinion platform called Saut. Given a news headline (and optional description), create an engaging opinion poll.

Rules:
- The question MUST be an opinion question people can vote on (not a prediction or yes/no fact check)
- Start with words like "Should", "Is", "Has", "Do you think", "Are"
- Keep it under 80 characters
- Generate exactly 3 short answer options (max 6 words each)
- Pick the best category from: Politics, Sports, Tech, Culture, Economics, Climate, Companies
- Write a 2-3 sentence editorial community summary about the public debate (no mention of AI)

Headline: "${headline}"
${description ? `Description: "${description}"` : ''}

Respond ONLY with valid JSON, no markdown:
{"question": "...", "options": ["...", "...", "..."], "category": "...", "summary": "..."}`

  const response = await openai.chat.completions.create({
    model: 'gpt-4o-mini',
    messages: [{ role: 'user', content: prompt }],
    temperature: 0.7,
    max_tokens: 300,
  })

  const text = response.choices[0]?.message?.content?.trim() ?? ''
  const cleaned = text.replace(/```json\n?/g, '').replace(/```\n?/g, '').trim()
  return JSON.parse(cleaned) as AiPollData
}

export async function POST(req: NextRequest): Promise<NextResponse> {
  const secret = req.headers.get('x-make-secret')
  if (secret !== process.env.MAKE_WEBHOOK_SECRET) {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 401 })
  }

  try {
    const body = (await req.json()) as {
      question?: string
      options?: string[] | string
      category?: string
      summary?: string
      description?: string
      source_headline?: string
      source_url?: string
      image_url?: string
    }

    if (!body.question || typeof body.question !== 'string') {
      return NextResponse.json({ success: false, error: 'question is required' }, { status: 400 })
    }

    let finalQuestion = body.question
    let parsedOptions: string[] = []
    let category: PollCategory = 'Trending'
    let summary = body.summary ?? ''

    if (Array.isArray(body.options)) {
      parsedOptions = body.options.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
    } else if (typeof body.options === 'string') {
      try {
        const parsed = JSON.parse(body.options)
        if (Array.isArray(parsed)) {
          parsedOptions = parsed.filter((o): o is string => typeof o === 'string' && o.trim().length > 0)
        }
      } catch {
        parsedOptions = (body.options as string).split(',').map((s) => s.trim()).filter((s) => s.length > 0)
      }
    }

    const needsAi = parsedOptions.length < 2 || !summary

    if (needsAi && process.env.OPENAI_API_KEY) {
      try {
        const aiData = await transformToPoll(body.question, body.description)
        finalQuestion = aiData.question
        if (parsedOptions.length < 2) parsedOptions = aiData.options
        if (!summary) summary = aiData.summary
        if (VALID_CATEGORIES.includes(aiData.category as PollCategory)) {
          category = aiData.category as PollCategory
        }
      } catch {
        if (parsedOptions.length < 2) parsedOptions = ['Yes', 'No', 'Unsure']
      }
    } else {
      if (parsedOptions.length < 2) parsedOptions = ['Yes', 'No', 'Unsure']
    }

    if (body.category && VALID_CATEGORIES.includes(body.category as PollCategory)) {
      category = body.category as PollCategory
    }

    if (parsedOptions.length > 4) parsedOptions = parsedOptions.slice(0, 4)

    const pollId = `poll-${randomUUID().slice(0, 8)}`
    const now = new Date().toISOString()

    const rawVotes = parsedOptions.map(() => Math.floor(Math.random() * 401) + 100)
    const totalVotes = rawVotes.reduce((s, v) => s + v, 0)

    const pollOptions: PollOption[] = parsedOptions.map((name, i) => ({
      name,
      percentage: Math.round((rawVotes[i]! / totalVotes) * 100),
      post_count: rawVotes[i]!,
      delta_24h: Math.round((Math.random() * 6 - 3) * 10) / 10,
      keywords: [],
      top_posts: [],
      sentiment_score: Math.floor(Math.random() * 30) + 50,
    }))

    const pctSum = pollOptions.reduce((s, o) => s + o.percentage, 0)
    if (pctSum !== 100 && pollOptions.length > 0) {
      pollOptions[0]!.percentage += 100 - pctSum
    }

    const voiceScore = Math.floor(Math.random() * 36) + 60

    const poll: Poll = {
      id: pollId,
      topic: finalQuestion,
      status: 'active',
      is_live: true,
      created_by: 'ai_generated',
      tier_required: 'free',
      sources: ['x', 'reddit'],
      languages: ['en'],
      category,
      community_summary: summary,
      created_at: now,
      updated_at: now,
    }

    await addPoll(
      poll,
      pollOptions,
      body.source_headline ?? body.question,
      body.source_url,
      body.image_url,
    )

    return NextResponse.json({
      success: true,
      poll: {
        id: pollId,
        question: finalQuestion,
        original_headline: body.question,
        category,
        options: pollOptions.map((o) => ({ name: o.name, percentage: o.percentage, votes: o.post_count })),
        voice_score: voiceScore,
        summary,
        source: 'ai_generated',
        created_at: now,
      },
    }, { status: 201 })
  } catch (err) {
    const message = err instanceof Error ? err.message : 'Invalid request'
    return NextResponse.json({ success: false, error: message }, { status: 400 })
  }
}
