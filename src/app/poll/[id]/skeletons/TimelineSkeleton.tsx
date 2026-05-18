export function TimelineSkeleton() {
  return (
    <div aria-hidden className="space-y-4">
      {[0, 1, 2, 3].map((i) => (
        <div key={i} className="flex gap-4 items-start animate-pulse">
          <div className="w-2 h-2 rounded-full bg-bg-secondary/70 mt-2 shrink-0" />
          <div className="flex-1 space-y-2">
            <div className="h-3 w-24 bg-bg-secondary/60 rounded" />
            <div className="h-3 w-[80%] bg-bg-secondary/60 rounded" />
          </div>
        </div>
      ))}
    </div>
  )
}
