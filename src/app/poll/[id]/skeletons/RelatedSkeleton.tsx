export function RelatedSkeleton() {
  return (
    <div aria-hidden>
      <div className="h-4 w-28 bg-bg-secondary/70 rounded animate-pulse mb-4" />
      <div className="grid grid-cols-1 md:grid-cols-3 gap-3">
        {[0, 1, 2].map((i) => (
          <div
            key={i}
            className="rounded-lg border border-border p-4 animate-pulse"
          >
            <div className="h-3 bg-bg-secondary/70 rounded w-[85%] mb-2" />
            <div className="h-3 bg-bg-secondary/60 rounded w-[60%] mb-3" />
            <div className="h-2.5 bg-bg-secondary/50 rounded w-[40%]" />
          </div>
        ))}
      </div>
    </div>
  )
}
