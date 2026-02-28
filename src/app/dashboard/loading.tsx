export default function DashboardLoading() {
  return (
    <div className="flex h-screen bg-bg">
      <aside className="hidden lg:flex w-64 border-r border-border flex-col">
        <div className="px-5 py-5 border-b border-border">
          <div className="h-7 w-24 animate-pulse rounded bg-border" />
        </div>
        <div className="px-3 py-4 space-y-2">
          {Array.from({ length: 4 }).map((_, i) => (
            <div key={i} className="h-9 animate-pulse rounded-lg bg-border" />
          ))}
        </div>
      </aside>
      <main className="flex-1 overflow-y-auto p-8">
        <div className="max-w-6xl mx-auto space-y-6">
          <div className="h-8 w-48 animate-pulse rounded bg-border" />
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-24 animate-pulse rounded-xl bg-card border border-border" />
            ))}
          </div>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="h-64 animate-pulse rounded-xl bg-card border border-border" />
            ))}
          </div>
        </div>
      </main>
    </div>
  )
}
