import { cn } from '@/lib/utils'

const variants = {
  default: 'bg-card text-muted border border-border',
  support: 'bg-support/10 text-support border border-support/20',
  oppose: 'bg-oppose/10 text-oppose border border-oppose/20',
  neutral: 'bg-neutral/10 text-neutral border border-neutral/20',
  pro: 'bg-pro/10 text-pro border border-pro/20',
  enterprise: 'bg-enterprise/10 text-enterprise border border-enterprise/20',
  live: 'bg-support/10 text-support border border-support/20',
  accent: 'bg-accent/10 text-accent border border-accent/20',
} as const

interface BadgeProps {
  variant?: keyof typeof variants
  children: React.ReactNode
  className?: string
}

export function Badge({ variant = 'default', children, className }: BadgeProps): React.ReactElement {
  return (
    <span
      className={cn(
        'inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-medium',
        variants[variant],
        className
      )}
    >
      {children}
    </span>
  )
}
