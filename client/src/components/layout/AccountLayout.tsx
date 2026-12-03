import { NavLink, Outlet } from 'react-router-dom'
import { Download, Heart, LayoutGrid, LifeBuoy, MessageSquare, Package, Settings, ShieldCheck } from 'lucide-react'
import { useAuth } from '@/providers/auth'
import { cn, initials } from '@/lib/utils'

const links = [
  { to: '/account', label: 'Overview', icon: LayoutGrid, end: true },
  { to: '/account/orders', label: 'Orders', icon: Package },
  { to: '/account/deliveries', label: 'Deliveries', icon: Download },
  { to: '/account/wishlist', label: 'Wishlist', icon: Heart },
  { to: '/account/reviews', label: 'Reviews', icon: MessageSquare },
  { to: '/account/support', label: 'Support tickets', icon: LifeBuoy },
  { to: '/account/settings', label: 'Account settings', icon: Settings },
]

export function AccountLayout() {
  const { user } = useAuth()

  return (
    <div className="container py-8 sm:py-12">
      <div className="grid gap-8 lg:grid-cols-[240px_1fr]">
        <aside>
          <div className="rounded-2xl border border-line bg-surface p-4">
            <div className="flex items-center gap-3">
              <span className="brand-chip flex h-10 w-10 items-center justify-center rounded-full text-xs font-semibold text-white">
                {user ? initials(user.name) : 'DS'}
              </span>
              <div className="min-w-0">
                <p className="truncate text-sm font-medium text-ink">{user?.name ?? 'Customer'}</p>
                <p className="truncate text-xs text-ink-muted">{user?.email}</p>
              </div>
            </div>
            {user?.emailVerified === false ? (
              <p className="mt-3 flex items-start gap-1.5 rounded-lg bg-amber-500/10 p-2 text-xs leading-relaxed text-amber-400">
                <ShieldCheck className="mt-0.5 h-3 w-3 shrink-0" /> Confirm your email to secure your account.
              </p>
            ) : null}
          </div>

          <nav className="mt-4 flex gap-1 overflow-x-auto rounded-2xl border border-line bg-surface p-1.5 no-scrollbar lg:flex-col lg:overflow-visible" aria-label="Account navigation">
            {links.map((link) => (
              <NavLink
                key={link.to}
                to={link.to}
                end={link.end}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center gap-2.5 rounded-xl px-3 py-2.5 text-[13px] font-medium transition-colors',
                    isActive ? 'bg-surface-alt text-ink' : 'text-ink-muted hover:bg-surface-alt/70 hover:text-ink',
                  )
                }
              >
                <link.icon className="h-4 w-4" aria-hidden />
                {link.label}
              </NavLink>
            ))}
          </nav>
        </aside>

        <div className="min-w-0">
          <Outlet />
        </div>
      </div>
    </div>
  )
}
