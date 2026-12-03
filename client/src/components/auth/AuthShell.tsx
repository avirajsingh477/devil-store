import type { ReactNode } from 'react'
import { Link } from 'react-router-dom'
import { BadgeCheck, Headphones, ShieldCheck, Zap } from 'lucide-react'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { useStore } from '@/providers/store'

const points = [
  { icon: Zap, title: 'Fast fulfilment', copy: 'Digital orders handled by a real team.' },
  { icon: ShieldCheck, title: 'Protected checkout', copy: 'Manual payment verification on every order.' },
  { icon: Headphones, title: 'Support that replies', copy: 'Tickets answered by email and in your account.' },
]

export function AuthShell({
  title,
  description,
  children,
  footer,
}: {
  title: string
  description: string
  children: ReactNode
  footer?: ReactNode
}) {
  const { settings } = useStore()

  return (
    <div className="container py-10 sm:py-16">
      <div className="mx-auto grid max-w-5xl overflow-hidden rounded-3xl border border-line bg-surface lg:grid-cols-2">
        <div className="p-6 sm:p-10">
          <Link to="/" className="inline-flex items-center" aria-label={`${settings.storeName} home`}>
            <span className="inline-flex h-12 w-12 overflow-hidden rounded-full">
              <BrandLogo alt="" className="h-full w-full scale-[1.42]" />
            </span>
          </Link>

          <h1 className="mt-8 font-display text-2xl font-semibold tracking-tight sm:text-3xl">{title}</h1>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">{description}</p>

          <div className="mt-7">{children}</div>
          {footer ? <div className="mt-6 text-sm text-ink-muted">{footer}</div> : null}
        </div>

        <aside className="relative hidden flex-col justify-between overflow-hidden bg-surface-sunken p-10 text-white lg:flex">
          <div
            className="pointer-events-none absolute inset-0 opacity-[0.09]"
            style={{
              backgroundImage:
                'radial-gradient(circle at 25% 15%, #fff 0, transparent 42%), radial-gradient(circle at 80% 85%, #D93636 0, transparent 45%)',
            }}
            aria-hidden
          />
          <div className="relative">
            <p className="text-xs font-medium tracking-[0.01em] text-white/45">{settings.tagline}</p>
            <h2 className="mt-4 font-display text-3xl font-semibold leading-tight">
              Digital goods,
              <br />
              handled properly.
            </h2>
            <p className="mt-3 max-w-xs text-[15px] leading-relaxed text-white/55">
              One account for orders, delivery details, support tickets and reviews.
            </p>
          </div>
          <ul className="relative space-y-4">
            {points.map((point) => (
              <li key={point.title} className="flex items-start gap-3">
                <span className="mt-0.5 flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-white/10">
                  <point.icon className="h-4 w-4" />
                </span>
                <div>
                  <p className="text-sm font-medium">{point.title}</p>
                  <p className="text-xs text-white/50">{point.copy}</p>
                </div>
              </li>
            ))}
          </ul>
          <div className="relative flex items-center gap-2 text-xs text-white/40">
            <BadgeCheck className="h-4 w-4" /> {settings.supportEmail}
          </div>
        </aside>
      </div>
    </div>
  )
}
