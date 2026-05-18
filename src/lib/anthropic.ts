import Anthropic from '@anthropic-ai/sdk'

let _anthropic: Anthropic | null = null

export function getAnthropic() {
  if (!_anthropic) {
    _anthropic = new Anthropic({ apiKey: process.env.ANTHROPIC_API_KEY! })
  }
  return _anthropic
}

export interface ClaudeJsonOpts {
  model?: string
  max_tokens?: number
  temperature?: number
  system?: string
}

/**
 * Send a single-shot prompt to Claude and parse the response as JSON.
 * Strips ```json ... ``` fences if Claude returns them, and falls back to
 * extracting the first JSON object/array if the body has prose around it.
 */
export async function claudeJson<T = unknown>(prompt: string, opts: ClaudeJsonOpts = {}): Promise<T> {
  const text = await claudeText(prompt, opts)
  return parseClaudeJson<T>(text)
}

export async function claudeText(prompt: string, opts: ClaudeJsonOpts = {}): Promise<string> {
  const msg = await getAnthropic().messages.create({
    model: opts.model ?? 'claude-haiku-4-5-20251001',
    max_tokens: opts.max_tokens ?? 1024,
    temperature: opts.temperature ?? 0.3,
    ...(opts.system ? { system: opts.system } : {}),
    messages: [{ role: 'user', content: prompt }],
  })
  return msg.content
    .filter((b): b is Anthropic.TextBlock => b.type === 'text')
    .map((b) => b.text)
    .join('')
    .trim()
}

export function parseClaudeJson<T = unknown>(text: string): T {
  const stripped = text.replace(/^\s*```(?:json)?\s*/i, '').replace(/\s*```\s*$/i, '').trim()
  try {
    return JSON.parse(stripped) as T
  } catch {
    // Try to extract first {...} or [...] block
    const objMatch = stripped.match(/\{[\s\S]*\}/)
    const arrMatch = stripped.match(/\[[\s\S]*\]/)
    const block = objMatch && arrMatch
      ? (objMatch.index! < arrMatch.index! ? objMatch[0] : arrMatch[0])
      : (objMatch?.[0] ?? arrMatch?.[0])
    if (block) return JSON.parse(block) as T
    throw new Error('Claude response was not parseable JSON')
  }
}
