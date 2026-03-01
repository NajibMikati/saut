export default function DashboardLoading() {
  return (
    <div className="px-6 py-5 space-y-4">
      <div className="h-4 w-24 rounded-lg bg-[#f3f4f6] animate-pulse" />
      <div className="h-10 w-full rounded-xl bg-[#f3f4f6] animate-pulse" />
      <div className="rounded-xl border border-[#e5e7eb] p-4 space-y-3">
        {Array.from({ length: 5 }).map((_, i) => (
          <div key={i} className="h-8 w-full rounded-lg bg-[#f3f4f6] animate-pulse" />
        ))}
      </div>
    </div>
  )
}
