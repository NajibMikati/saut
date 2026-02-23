import { cn } from '@/lib/utils'

interface CardProps {
  children: React.ReactNode
  className?: string
  hover?: boolean
}

export function Card({ children, className, hover = false }: CardProps): React.ReactElement {
  return (
    <div
      className={cn(
        'relative bg-card rounded-2xl border border-border p-5',
        hover && 'transition-all duration-200 hover:shadow-lg hover:shadow-black/20',
        className
      )}
    >
      {children}
    </div>
  )
}

interface CardHeaderProps {
  children: React.ReactNode
  className?: string
}

export function CardHeader({ children, className }: CardHeaderProps): React.ReactElement {
  return (
    <div className={cn('flex items-start justify-between gap-3', className)}>
      {children}
    </div>
  )
}

interface CardFooterProps {
  children: React.ReactNode
  className?: string
}

export function CardFooter({ children, className }: CardFooterProps): React.ReactElement {
  return (
    <div className={cn('flex items-center justify-between pt-2 border-t border-border', className)}>
      {children}
    </div>
  )
}
