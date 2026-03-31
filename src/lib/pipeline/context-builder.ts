import { getCountryConfig, type CountryConfig } from './country-config'

const GENERIC = `Classify public opinion posts. Read for intent, not surface tone. Sarcasm/humor may mask real positions.`

const CATEGORIES: Record<string, string> = {
  Tech: 'Tech policy splits innovation excitement vs privacy concern. Gov tech projects face data handling scrutiny.',
  Economics: 'Economic discourse is emotional — daily life impact. Personal testimony vs policy analysis.',
  Politics: 'Requires local power dynamics understanding. "Neutral" may be deeply partisan in context.',
  Infrastructure: 'Grounded in lived experience. Personal anecdotes carry weight as data.',
  Security: 'Security topics carry emotional weight. Distinguish policy critique from fear-based reactions.',
  Environment: 'Environmental discourse spans science, economics, and activism. Look for local impact framing.',
}

export function buildClassificationContext(country: string, category?: string | null): string {
  const cfg = getCountryConfig(country)
  return buildClassificationContextFromConfig(cfg, category)
}

export function buildClassificationContextFromConfig(cfg: CountryConfig, category?: string | null): string {
  const base = cfg.classificationContext || GENERIC

  const slangBlock = Object.keys(cfg.slang).length > 0
    ? `\nLocal slang: ${Object.entries(cfg.slang).map(([k, v]) => `"${k}"=${v}`).join(', ')}.`
    : ''

  const catBlock = CATEGORIES[category ?? ''] ?? ''

  return `${base}${slangBlock}\n\n${catBlock}`.trim()
}
