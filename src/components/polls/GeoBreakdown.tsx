import { cn } from '@/lib/utils'

interface GeoBreakdownProps {
  geoData: Record<string, number>
  languageData: Record<string, number>
  className?: string
}

export function GeoBreakdown({
  geoData,
  languageData,
  className,
}: GeoBreakdownProps): React.ReactElement {
  const sortedGeo = Object.entries(geoData)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 10)

  const sortedLang = Object.entries(languageData)
    .sort(([, a], [, b]) => b - a)
    .slice(0, 5)

  return (
    <div className={cn('space-y-6', className)}>
      <div>
        <h4 className="mb-3 text-sm font-medium text-text/80">Top Regions</h4>
        <div className="space-y-2">
          {sortedGeo.map(([region, pct]) => (
            <div key={region} className="flex items-center gap-3">
              <span className="w-24 shrink-0 truncate text-sm text-muted">{region}</span>
              <div className="h-2 flex-1 overflow-hidden rounded-full bg-border">
                <div
                  className="h-full rounded-full bg-accent"
                  style={{ width: `${pct}%` }}
                />
              </div>
              <span className="w-12 text-right text-xs tabular-nums text-muted">
                {pct.toFixed(1)}%
              </span>
            </div>
          ))}
        </div>
      </div>

      <div>
        <h4 className="mb-3 text-sm font-medium text-text/80">Languages</h4>
        <div className="flex flex-wrap gap-2">
          {sortedLang.map(([lang, pct]) => (
            <span
              key={lang}
              className="inline-flex items-center gap-1.5 rounded-full bg-border px-3 py-1 text-xs text-text/80"
            >
              {lang.toUpperCase()}
              <span className="text-muted">{pct.toFixed(0)}%</span>
            </span>
          ))}
        </div>
      </div>
    </div>
  )
}
