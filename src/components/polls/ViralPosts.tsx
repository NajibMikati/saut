import type { PollPost } from '@/types'
import { formatNumber, formatHandle, cn } from '@/lib/utils'
import { PlatformLogo } from '@/components/dashboard/ui'

interface ViralPostsProps {
  posts: PollPost[]
  className?: string
}

const PLATFORM_META: Record<string, { logoKey?: 'X' | 'Reddit'; fallback?: string; color: string }> = {
  reddit:  { logoKey: 'Reddit', color: '#FF4500' },
  x:       { logoKey: 'X',      color: '#000000' },
  youtube: { fallback: '▶',     color: '#FF0000' },
}

export function ViralPosts({ posts, className }: ViralPostsProps): React.ReactElement {
  return (
    <div className={cn('space-y-3', className)}>
      {posts.map((post) => {
        const meta = PLATFORM_META[post.platform]
        return (
          <a
            key={post.url}
            href={post.url}
            target="_blank"
            rel="noopener noreferrer"
            className="block rounded-xl bg-card border border-border p-3 transition-[background-color] duration-150 ease-[cubic-bezier(0.23,1,0.32,1)] hover:bg-card-hover"
          >
            <div className="flex items-start gap-2">
              <span className="shrink-0 mt-0.5" style={{ color: meta?.color ?? 'currentColor' }}>
                {meta?.logoKey
                  ? <PlatformLogo platform={meta.logoKey} size={14} />
                  : <span className="text-sm">{meta?.fallback ?? '·'}</span>}
              </span>
              <div className="min-w-0 flex-1">
                <p className="text-sm text-text/80 line-clamp-2">{post.text}</p>
                <div className="mt-1.5 flex items-center gap-3 text-xs text-muted">
                  <span>{formatHandle(post.author)}</span>
                  <span>{formatNumber(post.engagement)} engagements</span>
                </div>
              </div>
            </div>
          </a>
        )
      })}
    </div>
  )
}
