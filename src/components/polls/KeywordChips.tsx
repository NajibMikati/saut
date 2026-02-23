import { cn } from '@/lib/utils'

interface KeywordChipsProps {
  keywords: string[]
  className?: string
}

export function KeywordChips({ keywords, className }: KeywordChipsProps): React.ReactElement {
  return (
    <div className={cn('flex flex-wrap gap-1.5', className)}>
      {keywords.map((keyword) => (
        <span
          key={keyword}
          className="inline-flex items-center rounded-full bg-accent/10 px-2.5 py-0.5 text-xs font-medium text-accent border border-accent/20"
        >
          {keyword}
        </span>
      ))}
    </div>
  )
}
