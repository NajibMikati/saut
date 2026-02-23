export default function PollLoading(): React.ReactElement {
  return (
    <main className="min-h-screen bg-bg py-8">
      <div className="mx-auto max-w-4xl space-y-8 p-4">
        <div className="space-y-3">
          <div className="h-8 w-3/4 animate-pulse rounded bg-border" />
          <div className="h-4 w-48 animate-pulse rounded bg-border" />
        </div>
        <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
          <div className="h-96 animate-pulse rounded-2xl bg-card border border-border" />
          <div className="space-y-6">
            <div className="h-44 animate-pulse rounded-2xl bg-card border border-border" />
            <div className="h-44 animate-pulse rounded-2xl bg-card border border-border" />
          </div>
        </div>
      </div>
    </main>
  )
}
