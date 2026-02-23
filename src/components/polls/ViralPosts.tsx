import type { PollPost } from '@/types'
import { formatNumber } from '@/lib/utils'
import { cn } from '@/lib/utils'

interface ViralPostsProps {
  posts: PollPost[]
  className?: string
}

const PLATFORM_ICONS: Record<string, string> = {
  reddit: '🔴',
  x: '𝕏',
  youtube: '▶️',
}

export function ViralPosts({ posts, className }: ViralPostsProps): React.ReactElement {
  return (
    <div className={cn('space-y-3', className)}>
      {posts.map((post) => (
        <a
          key={post.url}
          href={post.url}
          target="_blank"
          rel="noopener noreferrer"
          className="block rounded-xl bg-card border border-border p-3 transition-colors hover:bg-card-hover"
        >
          <div className="flex items-start gap-2">
            <span className="shrink-0 text-sm">{PLATFORM_ICONS[post.platform] ?? '📝'}</span>
            <div className="min-w-0 flex-1">
              <p className="text-sm text-text/80 line-clamp-2">{post.text}</p>
              <div className="mt-1.5 flex items-center gap-3 text-xs text-muted">
                <span>@{post.author}</span>
                <span>{formatNumber(post.engagement)} engagements</span>
              </div>
            </div>
          </div>
        </a>
      ))}
    </div>
  )
}
