import { Minus, Plus, Star } from 'lucide-react'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/data'
import type { StockLevel } from '@/lib/types'
import type { ReactNode } from 'react'

export function PriceTag({
  cents,
  compareAt,
  format,
  size = 'md',
  className,
}: {
  cents: number
  compareAt?: number | null
  format: (cents: number) => string
  size?: 'sm' | 'md' | 'lg'
  className?: string
}) {
  const sizes = {
    sm: 'text-[15px]',
    md: 'text-[18px]',
    lg: 'text-[30px]',
  }
  return (
    <span className={cn('flex flex-wrap items-baseline gap-2', className)}>
      <span className={cn('font-display font-semibold tracking-[-0.01em] text-ink', sizes[size])}>{format(cents)}</span>
      {compareAt && compareAt > cents ? (
        <span className="text-[13px] text-ink-faint line-through">{format(compareAt)}</span>
      ) : null}
    </span>
  )
}

export function RatingStars({
  average,
  count,
  size = 'sm',
  className,
}: {
  average: number
  count?: number
  size?: 'sm' | 'md'
  className?: string
}) {
  const starSize = size === 'sm' ? 'h-3.5 w-3.5' : 'h-4 w-4'
  return (
    <span className={cn('inline-flex items-center gap-1.5', className)} aria-label={`Rated ${average.toFixed(1)} out of 5`}>
      <span className="flex items-center gap-0.5" aria-hidden>
        {[1, 2, 3, 4, 5].map((star) => (
          <Star
            key={star}
            className={cn(
              starSize,
              star <= Math.round(average) ? 'fill-[#E7B23B] text-[#E7B23B]' : 'fill-transparent text-line-strong',
            )}
            strokeWidth={1.6}
          />
        ))}
      </span>
      <span className="text-xs text-ink-muted">
        {average > 0 ? average.toFixed(1) : 'New'}
        {typeof count === 'number' && count > 0 ? ` (${count})` : ''}
      </span>
    </span>
  )
}

const stockTone: Record<StockLevel, { tone: 'success' | 'warning' | 'neutral'; label: string }> = {
  in_stock: { tone: 'success', label: 'In stock' },
  low_stock: { tone: 'warning', label: 'Low stock' },
  out_of_stock: { tone: 'neutral', label: 'Out of stock' },
}

export function StockPill({ level, className }: { level: StockLevel; className?: string }) {
  const entry = stockTone[level]
  return (
    <Badge tone={entry.tone} className={className}>
      <span
        className={cn(
          'h-1.5 w-1.5 rounded-full',
          level === 'in_stock' ? 'bg-emerald-400' : level === 'low_stock' ? 'bg-amber-400' : 'bg-ink-faint',
        )}
        aria-hidden
      />
      {entry.label}
    </Badge>
  )
}

export function QuantityStepper({
  value,
  onChange,
  min = 1,
  max = 10,
  disabled,
  size = 'md',
}: {
  value: number
  onChange: (value: number) => void
  min?: number
  max?: number
  disabled?: boolean
  size?: 'sm' | 'md'
}) {
  const button =
    size === 'sm'
      ? 'h-7 w-7'
      : 'h-9 w-9'
  return (
    <div className={cn('inline-flex items-center rounded-xl border border-line bg-surface', disabled && 'opacity-60')}>
      <button
        type="button"
        className={cn('flex items-center justify-center rounded-l-xl text-ink-muted transition-colors hover:bg-surface-alt hover:text-ink disabled:opacity-40', button)}
        onClick={() => onChange(Math.max(min, value - 1))}
        disabled={disabled || value <= min}
        aria-label="Decrease quantity"
      >
        <Minus className="h-3.5 w-3.5" />
      </button>
      <span className={cn('text-center text-sm font-medium tabular-nums', size === 'sm' ? 'w-7' : 'w-9')} aria-live="polite">
        {value}
      </span>
      <button
        type="button"
        className={cn('flex items-center justify-center rounded-r-xl text-ink-muted transition-colors hover:bg-surface-alt hover:text-ink disabled:opacity-40', button)}
        onClick={() => onChange(Math.min(max, value + 1))}
        disabled={disabled || value >= max}
        aria-label="Increase quantity"
      >
        <Plus className="h-3.5 w-3.5" />
      </button>
    </div>
  )
}

export function SectionHeading({
  eyebrow,
  title,
  description,
  action,
  align = 'left',
  className,
}: {
  eyebrow?: string
  title: string
  description?: string
  action?: ReactNode
  align?: 'left' | 'center'
  className?: string
}) {
  return (
    <div
      className={cn(
        'flex flex-wrap items-end justify-between gap-4',
        align === 'center' && 'flex-col items-center justify-center text-center',
        className,
      )}
    >
      <div className={cn('max-w-2xl', align === 'center' && 'mx-auto')}>
        {eyebrow ? <p className="eyebrow mb-2.5">{eyebrow}</p> : null}
        <h2 className="font-display text-[26px] font-semibold sm:text-[32px] sm:leading-[1.15]">{title}</h2>
        {description ? <p className="mt-2.5 text-base leading-[1.7] text-ink-muted">{description}</p> : null}
      </div>
      {action ? <div className="shrink-0">{action}</div> : null}
    </div>
  )
}
