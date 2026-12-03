import { cn } from '@/lib/utils'
import type { ReactNode } from 'react'

export function Marquee({
  children,
  className,
  speed = 34,
  reverse = false,
}: {
  children: ReactNode
  className?: string
  speed?: number
  reverse?: boolean
}) {
  return (
    <div className={cn('group relative overflow-hidden', className)} aria-hidden>
      <div
        className={cn(
          'flex w-max items-center gap-14 group-hover:[animation-play-state:paused] motion-reduce:animate-none',
          reverse ? 'animate-[marquee_34s_linear_infinite_reverse]' : 'animate-[marquee_34s_linear_infinite]',
        )}
        style={{ animationDuration: `${speed}s` }}
      >
        <div className="flex items-center gap-14">{children}</div>
        <div className="flex items-center gap-14">{children}</div>
      </div>
      <div className="pointer-events-none absolute inset-y-0 left-0 w-16 bg-gradient-to-r from-surface to-transparent" />
      <div className="pointer-events-none absolute inset-y-0 right-0 w-16 bg-gradient-to-l from-surface to-transparent" />
    </div>
  )
}
