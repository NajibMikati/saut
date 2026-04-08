'use client'

import { useState } from 'react'

interface Source {
  name: string; favicon: string; headline: string; url?: string
  timeAgo: string; publishedAt?: string; credibility: string; stance: string
}

interface Props { sources: Source[] }

function extractDomain(url: string): string {
  try {
    if (url.includes('news.google.com')) {
      const m = url.match(/url=(https?[^&]+)/)
      if (m) return new URL(decodeURIComponent(m[1]!)).hostname.replace('www.', '')
    }
    return new URL(url).hostname.replace('www.', '')
  } catch { return 'source' }
}

export function PollSources({ sources }: Props) {
  const [showAll, setShowAll] = useState(false)
  const visible = showAll ? sources : sources.slice(0, 8)

  if (sources.length === 0) return null

  return (
    <div>
      {visible.map((src, idx) => {
        const dom = extractDomain(src.url ?? '')
        return (
          <a key={`${src.headline}-${idx}`} href={src.url || '#'} target="_blank" rel="noopener noreferrer"
            className="flex items-center gap-3 py-3 border-b border-border-subtle last:border-b-0 group hover:bg-bg-secondary -mx-2 px-2 rounded-lg transition-colors"
          >
            <img
              src={`https://www.google.com/s2/favicons?domain=${dom}&sz=32`}
              alt="" className="w-4 h-4 shrink-0 rounded-sm"
              onError={e => { (e.target as HTMLImageElement).style.display = 'none' }}
            />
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
