import { useRef, useState } from 'react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

type Props = {
  to: string
  variant?: 'default' | 'outline' | 'subtle' | 'ghost'
  children: React.ReactNode
  className?: string
  buttonClassName?: string
}

export function MagneticButton({ to, variant = 'default', children, className, buttonClassName }: Props) {
  const ref = useRef<HTMLSpanElement>(null)
  const [offset, setOffset] = useState({ x: 0, y: 0 })

  const onMove = (e: React.PointerEvent<HTMLSpanElement>) => {
    const el = ref.current
    if (!el) return
    const rect = el.getBoundingClientRect()
    const x = e.clientX - rect.left - rect.width / 2
    const y = e.clientY - rect.top - rect.height / 2
    setOffset({ x: x * 0.22, y: y * 0.22 })
  }
  const onLeave = () => setOffset({ x: 0, y: 0 })

  return (
    <span
      ref={ref}
      onPointerMove={onMove}
      onPointerLeave={onLeave}
      className={cn('inline-block will-change-transform', className)}
      style={{
        transform: `translate3d(${offset.x}px, ${offset.y}px, 0)`,
        transition: 'transform 0.35s cubic-bezier(0.22, 1, 0.36, 1)',
      }}
    >
      <Button asChild variant={variant} size="lg" className={cn('min-w-[170px] text-white', buttonClassName)}>
        <Link to={to}>{children}</Link>
      </Button>
    </span>
  )
}