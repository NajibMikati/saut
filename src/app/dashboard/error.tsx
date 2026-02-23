'use client'

interface ErrorProps {
  error: Error & { digest?: string }
  reset: () => void
}

export default function DashboardError({ error, reset }: ErrorProps): React.ReactElement {
  return (
    <div className="flex min-h-screen items-center justify-center bg-bg px-4">
      <div className="text-center space-y-4">
        <h2 className="text-xl font-semibold text-text">Something went wrong</h2>
        <p className="text-sm text-muted">{error.message}</p>
        <button
          onClick={reset}
          className="rounded-lg bg-accent px-4 py-2 text-sm font-medium text-white transition-colors hover:bg-accent/90"
        >
          Try again
        </button>
      </div>
    </div>
  )
}
