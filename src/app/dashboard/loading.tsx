export default function DashboardLoading(): React.ReactElement {
  return (
    <div className="min-h-screen bg-bg">
      <header className="sticky top-0 z-40 border-b border-border bg-bg/80 backdrop-blur-md">
        <div className="mx-auto flex max-w-7xl items-center justify-between px-4 py-4">
          <div className="h-6 w-16 animate-pulse rounded bg-border" />
          <div className="h-9 w-64 animate-pulse rounded-lg bg-border" />
        </div>
      </header>
      <div className="mx-auto max-w-7xl grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-4">
        {Array.from({ length: 6 }).map((_, i) => (
          <div key={i} className="h-80 animate-pulse rounded-2xl bg-card border border-border" />
        ))}
      </div>
    </div>
  )
}
