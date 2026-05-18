export function BioSkeleton() {
  return (
    <div aria-hidden className="mb-10">
      <div className="h-4 w-20 bg-bg-secondary/70 rounded animate-pulse mb-3" />
      <div className="space-y-2 max-w-prose">
        <div className="h-3 bg-bg-secondary/60 rounded w-full animate-pulse" />
        <div className="h-3 bg-bg-secondary/60 rounded w-[92%] animate-pulse" />
        <div className="h-3 bg-bg-secondary/60 rounded w-[78%] animate-pulse" />
      </div>
    </div>
  )
}
