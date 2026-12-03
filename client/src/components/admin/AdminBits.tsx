import type { ReactNode } from 'react'
import { cn } from '@/lib/utils'

export function AdminPageHeader({
  title,
  description,
  actions,
  breadcrumb,
}: {
  title: string
  description?: string
  actions?: ReactNode
  breadcrumb?: string
}) {
  return (
    <header className="flex flex-wrap items-end justify-between gap-4">
      <div>
        {breadcrumb ? <p className="text-xs font-medium tracking-[0.01em] text-ink-faint">{breadcrumb}</p> : null}
        <h1 className={cn('font-display text-2xl font-semibold tracking-tight', breadcrumb && 'mt-1.5')}>{title}</h1>
        {description ? <p className="mt-1.5 max-w-2xl text-[15px] leading-relaxed text-ink-muted">{description}</p> : null}
      </div>
      {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
    </header>
  )
}

export function StatCard({
  label,
  value,
  hint,
  icon,
  tone = 'default',
}: {
  label: string
  value: ReactNode
  hint?: string
  icon?: ReactNode
  tone?: 'default' | 'positive' | 'warning'
}) {
  return (
    <div className="rounded-xl border border-line bg-surface p-4">
      <div className="flex items-center justify-between gap-2">
        <p className="text-xs font-medium tracking-[0.01em] text-ink-faint">{label}</p>
        {icon ? <span className="text-ink-faint">{icon}</span> : null}
      </div>
      <p
        className={cn(
          'mt-3 font-display text-2xl font-semibold tracking-tight tabular-nums',
          tone === 'positive' && 'text-emerald-400',
          tone === 'warning' && 'text-amber-400',
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1 text-xs text-ink-faint">{hint}</p> : null}
    </div>
  )
}
