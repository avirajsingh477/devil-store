import { Link, Navigate, NavLink, Outlet, useLocation } from 'react-router-dom'
import {
  BookOpen,
  Boxes,
  ChartColumn,
  ClipboardList,
  CreditCard,
  ExternalLink,
  FolderTree,
  LayoutDashboard,
  LifeBuoy,
  Loader2,
  LogOut,
  Package,
  Settings,
  ShieldCheck,
  Star,
  Ticket,
  Users,
} from 'lucide-react'
import { useAuth } from '@/providers/auth'
import { BrandLogo } from '@/components/brand/BrandLogo'
import { Button } from '@/components/ui/button'
import { cn, initials } from '@/lib/utils'

const NAV_GROUPS = [
  {
    label: 'Overview',
    items: [
      { to: '/admin', label: 'Dashboard', icon: LayoutDashboard, end: true },
      { to: '/admin/analytics', label: 'Analytics', icon: ChartColumn },
    ],
  },
  {
    label: 'Catalogue',
    items: [
      { to: '/admin/products', label: 'Products', icon: Package },
      { to: '/admin/categories', label: 'Categories', icon: FolderTree },
      { to: '/admin/inventory', label: 'Inventory', icon: Boxes },
      { to: '/admin/reviews', label: 'Reviews', icon: Star },
      { to: '/admin/faqs', label: 'FAQs', icon: BookOpen },
    ],
  },
  {
    label: 'Sales',
    items: [
      { to: '/admin/orders', label: 'Orders', icon: ClipboardList },
      { to: '/admin/payments', label: 'Payments', icon: CreditCard },
      { to: '/admin/coupons', label: 'Coupons', icon: Ticket },
      { to: '/admin/customers', label: 'Customers', icon: Users },
    ],
  },
  {
    label: 'Operations',
    items: [
      { to: '/admin/support', label: 'Support', icon: LifeBuoy },
      { to: '/admin/settings', label: 'Settings', icon: Settings },
      { to: '/admin/settings/payment-gateways', label: 'Payment gateways', icon: CreditCard },
      { to: '/admin/audit', label: 'Audit log', icon: ShieldCheck },
    ],
  },
]

export function AdminLayout() {
  const { user, loading, signOut } = useAuth()
  const location = useLocation()

  if (loading) {
    return (
      <div className="flex min-h-dvh items-center justify-center gap-2 text-sm text-ink-muted">
        <Loader2 className="h-4 w-4 animate-spin" /> Checking your access…
      </div>
    )
  }

  if (!user) {
    // Remember where user tried to go
    const from = location.pathname
    // If trying to access admin routes, redirect to admin login
    if (from.startsWith('/admin')) {
      return <Navigate to="/admin/login" replace state={{ from }} />
    }
    // Otherwise redirect to customer login
    return <Navigate to="/login" replace state={{ from }} />
  }

  if (!['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(user.role)) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-3 px-6 text-center">
        <ShieldCheck className="h-8 w-8 text-ink-faint" />
        <h1 className="font-display text-xl font-semibold">Administrator access required</h1>
        <p className="max-w-sm text-sm text-ink-muted">This area is limited to store administrators.</p>
        <Button asChild variant="outline">
          <Link to="/">Back to the store</Link>
        </Button>
      </div>
    )
  }

  return (
    <div className="min-h-dvh bg-surface-sunken">
      <div className="mx-auto flex max-w-[1600px]">
        <aside className="sticky top-0 hidden h-dvh w-60 shrink-0 flex-col border-r border-line bg-surface lg:flex">
          <Link to="/admin" className="flex h-16 items-center gap-2.5 border-b border-line px-5">
            <BrandLogo className="h-9 w-9" />
            <span className="font-display text-[12px] font-semibold text-ink">Admin</span>
          </Link>
          <nav className="flex-1 space-y-6 overflow-y-auto px-3 py-5" aria-label="Admin navigation">
            {NAV_GROUPS.map((group) => (
              <div key={group.label}>
                <p className="px-2.5 text-xs font-medium tracking-[0.01em] text-ink-faint">{group.label}</p>
                <ul className="mt-1.5 space-y-0.5">
                  {group.items.map((item) => (
                    <li key={item.to}>
                      <NavLink
                        to={item.to}
                        end={item.end}
                        className={({ isActive }) =>
                          cn(
                            'flex items-center gap-2.5 rounded-lg px-2.5 py-2 text-[13px] font-medium transition-colors',
                            isActive
                              ? 'bg-brand/10 text-brand shadow-[inset_0_0_0_1px_rgba(255,32,32,0.18)]'
                              : 'text-ink-muted hover:bg-surface-alt/70 hover:text-ink',
                          )
                        }
                      >
                        <item.icon className="h-4 w-4" aria-hidden />
                        {item.label}
                      </NavLink>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="border-t border-line p-3">
            <div className="flex items-center gap-2.5 rounded-lg px-2 py-2">
              <span className="brand-chip flex h-8 w-8 items-center justify-center rounded-full text-xs font-semibold text-white">
                {initials(user.name)}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-xs font-medium text-ink">{user.name}</p>
                <p className="truncate text-xs text-ink-faint">{user.email}</p>
              </div>
            </div>
            <div className="mt-1 flex gap-1">
              <Button asChild variant="ghost" size="sm" className="flex-1 justify-start">
                <Link to="/">
                  <ExternalLink className="h-3.5 w-3.5" /> Storefront
                </Link>
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => void signOut()} aria-label="Sign out">
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </div>
          </div>
        </aside>

        <div className="min-w-0 flex-1">
          <header className="sticky top-0 z-30 flex h-16 items-center justify-between gap-3 border-b border-line bg-surface/90 px-4 backdrop-blur-md lg:hidden">
            <Link to="/admin" className="flex items-center gap-2" aria-label="Admin home">
              <BrandLogo className="h-8 w-8" />
              <span className="font-display text-[12px] font-semibold">Admin</span>
            </Link>
            <div className="flex items-center gap-2">
              <Button asChild variant="ghost" size="sm">
                <Link to="/">Storefront</Link>
              </Button>
              <Button variant="ghost" size="icon-sm" onClick={() => void signOut()} aria-label="Sign out">
                <LogOut className="h-3.5 w-3.5" />
              </Button>
            </div>
          </header>
          <nav
            className="flex gap-1 overflow-x-auto border-b border-line bg-surface px-3 py-2 no-scrollbar lg:hidden"
            aria-label="Admin navigation"
          >
            {NAV_GROUPS.flatMap((group) => group.items).map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                end={item.end}
                className={({ isActive }) =>
                  cn(
                    'flex shrink-0 items-center gap-1.5 rounded-lg px-2.5 py-1.5 text-[12px] font-medium',
                    isActive ? 'bg-brand/10 text-brand' : 'text-ink-muted',
                  )
                }
              >
                <item.icon className="h-3.5 w-3.5" />
                {item.label}
              </NavLink>
            ))}
          </nav>
          <main className="p-4 sm:p-6 lg:p-8">
            <Outlet />
          </main>
        </div>
      </div>
    </div>
  )
}