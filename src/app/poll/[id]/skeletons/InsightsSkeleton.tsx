export function InsightsSkeleton() {
  return (
    <div aria-hidden className="space-y-8">
      <div>
        <div className="h-5 w-40 bg-bg-secondary/70 rounded animate-pulse mb-3" />
        <div className="h-[280px] w-full rounded-lg bg-bg-secondary/50 animate-pulse" />
      </div>
      <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
        {[0, 1].map((i) => (
          <div
            key={i}
            className="rounded-lg border border-border p-4 animate-pulse"
          >
            <div className="h-3 w-32 bg-bg-secondary/70 rounded mb-3" />
            <div className="space-y-2">
              <div className="h-2.5 bg-bg-secondary/60 rounded w-full" />
              <div className="h-2.5 bg-bg-secondary/60 rounded w-[85%]" />
              <div className="h-2.5 bg-bg-secondary/60 rounded w-[70%]" />
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
