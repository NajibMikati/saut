'use client'

import { useState } from 'react'

interface Source {
  name: string; favicon: string; headline: string; url?: string
  timeAgo: string; publishedAt?: string; credibility: string; stance: string
}

interface Props { sources: Source[] }

const LOGO_BY_DOMAIN: Record<string, string> = {
  'bbc.com': '/logos/bbc.svg',
  'bbc.co.uk': '/logos/bbc.svg',
  'politico.eu': '/logos/politico.svg',
  'politico.com': '/logos/politico.svg',
  'theguardian.com': '/logos/guardian.svg',
  'ft.com': '/logos/ft.svg',
  'reuters.com': '/logos/reuters.svg',
  'nytimes.com': '/logos/nyt.svg',
  'washingtonpost.com': '/logos/wapo.svg',
  'cnn.com': '/logos/cnn.svg',
  'aljazeera.com': '/logos/aljazeera.svg',
  'bloomberg.com': '/logos/bloomberg.svg',
  'wsj.com': '/logos/wsj.svg',
  'apnews.com': '/logos/ap.svg',
  'theconversation.com': '/logos/theconversation.svg',
  'carnegieendowment.org': '/logos/carnegie.svg',
}

const LOGO_BY_NAME: Record<string, string> = {
  'bbc': '/logos/bbc.svg',
  'bbc news': '/logos/bbc.svg',
  'politico': '/logos/politico.svg',
  'the guardian': '/logos/guardian.svg',
  'guardian': '/logos/guardian.svg',
  'financial times': '/logos/ft.svg',
  'reuters': '/logos/reuters.svg',
  'the new york times': '/logos/nyt.svg',
  'new york times': '/logos/nyt.svg',
  'nyt': '/logos/nyt.svg',
  'the washington post': '/logos/wapo.svg',
  'washington post': '/logos/wapo.svg',
  'cnn': '/logos/cnn.svg',
  'al jazeera': '/logos/aljazeera.svg',
  'bloomberg': '/logos/bloomberg.svg',
  'wall street journal': '/logos/wsj.svg',
  'the wall street journal': '/logos/wsj.svg',
  'wsj': '/logos/wsj.svg',
  'associated press': '/logos/ap.svg',
  'ap news': '/logos/ap.svg',
  'the conversation': '/logos/theconversation.svg',
  'carnegie endowment': '/logos/carnegie.svg',
}

function extractDomain(url: string): string {
  try {
    if (url.includes('news.google.com')) {
      const m = url.match(/url=(https?[^&]+)/)
      if (m) return new URL(decodeURIComponent(m[1]!)).hostname.replace('www.', '')
    }
    return new URL(url).hostname.replace('www.', '')
  } catch { return '' }
}

function getSourceLogo(src: Source): string {
  const nameLower = src.name.toLowerCase().trim()
  if (LOGO_BY_NAME[nameLower]) return LOGO_BY_NAME[nameLower]!

  const domain = src.url ? extractDomain(src.url) : ''

  if (domain && LOGO_BY_DOMAIN[domain]) return LOGO_BY_DOMAIN[domain]!

  if (domain) return `https://icon.horse/icon/${domain}`

  return `https://icon.horse/icon/${encodeURIComponent(src.name.toLowerCase().replace(/\s+/g, ''))}.com`
}

export function PollSources({ sources }: Props) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? sources : sources.slice(0, 8)

  if (sources.length === 0) return null

  return (
    <div>
      {visible.map((src, idx) => {
        const logoUrl = getSourceLogo(src)
        const isLocal = logoUrl.startsWith('/logos/')
        return (
          <a key={`${src.headline}-${idx}`} href={src.url || '#'} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-3 py-3 border-b border-border-subtle last:border-b-0 group hover:bg-bg-secondary -mx-2 px-2 rounded-lg transition-colors"
          >
            <div className="w-8 h-8 shrink-0 flex items-center justify-center rounded bg-bg-tertiary/50">
              <img
                src={logoUrl}
                alt=""
                className={isLocal ? 'h-5 w-auto max-w-[24px] object-contain' : 'w-5 h-5 rounded-sm'}
                onError={e => {
                  const el = e.target as HTMLImageElement
                  const attempt = parseInt(el.dataset.retried || '0', 10)
                  const domain = src.url ? extractDomain(src.url) : ''
                  if (attempt === 0 && domain) {
                    el.dataset.retried = '1'
                    el.src = `https://www.google.com/s2/favicons?domain=${domain}&sz=64`
                  } else if (attempt <= 1) {
                    el.dataset.retried = '2'
                    el.src = `https://t2.gstatic.com/faviconV2?client=SOCIAL&type=FAVICON&fallback_opts=TYPE,SIZE,URL&url=https://${domain || encodeURIComponent(src.name)}&size=64`
                  } else {
                    el.style.display = 'none'
                  }
                }}
              />
            </div>
            <div className="min-w-0 flex-1">
              <span className="text-xs font-medium text-text-tertiary">{src.name}</span>
              <p className="text-sm text-text group-hover:text-[#22c55e] transition-colors line-clamp-1">{src.headline}</p>
            </div>
            <span className="text-xs text-text-tertiary shrink-0 ml-3 whitespace-nowrap">{src.timeAgo}</span>
          </a>
        )
      })}
      {sources.length > 8 && (
        <button onClick={() => setShowAll(!showAll)}
          className="mt-3 text-sm text-text-tertiary hover:text-text transition-colors cursor-pointer"
        >{showAll ? 'Show less' : `Show all ${sources.length} sources`}</button>
      )}
    </div>
  )
}
