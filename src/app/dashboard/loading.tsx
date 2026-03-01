export default function DashboardLoading() {
  return (
    <div className="flex flex-col h-full">
      <div className="sticky top-0 z-10 flex items-center justify-between px-6 py-3.5 bg-white/80 backdrop-blur-sm border-b border-gray-100">
        <div className="h-4 w-24 rounded-[8px] bg-gray-100 animate-pulse" />
      </div>
      <div className="flex items-center gap-6 px-5 py-2.5 bg-gray-50/60 border-b border-gray-100">
        {Array.from({ length: 4 }).map((_, i) => (
          <div key={i} className="h-4 w-20 rounded-[8px] bg-gray-100 animate-pulse" />
        ))}
      </div>
      <div className="flex-1 px-6 py-4 space-y-4">
        <div className="rounded-[12px] border border-gray-100 p-4 space-y-3">
          {Array.from({ length: 5 }).map((_, i) => (
            <div key={i} className="h-8 w-full rounded-[8px] bg-gray-100 animate-pulse" />
          ))}
        </div>
      </div>
    </div>
  )
}
