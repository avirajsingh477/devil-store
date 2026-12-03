import { Link } from 'react-router-dom'
import { ArrowRight, Heart, LifeBuoy, Package, PackageCheck } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useAuth } from '@/providers/auth'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/data'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { Order } from '@/lib/types'

type OverviewPayload = {
  stats: { totalOrders: number; openTickets: number; pendingDeliveries: number; wishlistCount: number }
  recentOrders: Order[]
  recentProducts: { id: string; name: string; slug: string; image: string | null; deliveredAt: string | null; orderId: string }[]
}

export function AccountOverviewPage() {
  const { user } = useAuth()
  const { money } = useStore()
  const { data, loading } = useAsync(() => api.get<OverviewPayload>('/account/overview'), [])

  const stats = [
    { label: 'Orders', value: data?.stats.totalOrders ?? 0, icon: Package, to: '/account/orders' },
    { label: 'Pending deliveries', value: data?.stats.pendingDeliveries ?? 0, icon: PackageCheck, to: '/account/orders' },
    { label: 'Open tickets', value: data?.stats.openTickets ?? 0, icon: LifeBuoy, to: '/account/support' },
    { label: 'Saved products', value: data?.stats.wishlistCount ?? 0, icon: Heart, to: '/account/wishlist' },
  ]

  return (
    <div>
      <header className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <p className="eyebrow">Account</p>
          <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
            Hey {user?.name.split(' ')[0] ?? 'there'}
          </h1>
          <p className="mt-1.5 text-sm text-ink-muted">Your orders, deliveries and support in one place.</p>
        </div>
        <Button asChild variant="outline" size="sm">
          <Link to="/shop">Browse catalogue</Link>
        </Button>
      </header>

      <div className="mt-6 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <Link
            key={stat.label}
            to={stat.to}
            className="group rounded-2xl border border-line bg-surface p-4 transition-colors hover:border-line-strong"
          >
            <div className="flex items-center justify-between">
              <stat.icon className="h-4 w-4 text-ink-faint" aria-hidden />
              <ArrowRight className="h-3.5 w-3.5 text-ink-faint opacity-0 transition-opacity group-hover:opacity-100" />
            </div>
            <p className="mt-4 font-display text-2xl font-semibold tabular-nums">
              {loading ? <Skeleton className="h-7 w-10" /> : stat.value}
            </p>
            <p className="mt-0.5 text-xs text-ink-muted">{stat.label}</p>
          </Link>
        ))}
      </div>

      <section className="mt-8 rounded-2xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-base font-semibold">Recent orders</h2>
          <Link to="/account/orders" className="text-xs text-ink-muted hover:text-ink">
            View all
          </Link>
        </div>
        {loading ? (
          <div className="space-y-3 p-5">
            <Skeleton className="h-12 w-full" />
            <Skeleton className="h-12 w-full" />
          </div>
        ) : data && data.recentOrders.length > 0 ? (
          <ul className="divide-y divide-line">
            {data.recentOrders.map((order) => (
              <li key={order.id}>
                <Link to={`/account/orders/${order.orderNumber}`} className="flex flex-wrap items-center justify-between gap-3 px-5 py-4 hover:bg-surface-alt/60">
                  <div>
                    <p className="text-sm font-medium text-ink">{order.orderNumber}</p>
                    <p className="text-xs text-ink-muted">
                      {formatDate(order.createdAt)} · {order.items.length} item{order.items.length === 1 ? '' : 's'}
                    </p>
                  </div>
                  <div className="flex items-center gap-2">
                    <OrderStatusBadge status={order.status} />
                    <PaymentStatusBadge status={order.paymentStatus} />
                    <span className="ml-1 text-sm font-medium">{money(order.totalCents)}</span>
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <div className="px-5 py-10 text-center text-sm text-ink-muted">
            No orders yet. <Link to="/shop" className="text-ink underline underline-offset-4">Start shopping</Link>.
          </div>
        )}
      </section>

      <section className="mt-6 rounded-2xl border border-line bg-surface">
        <div className="flex items-center justify-between border-b border-line px-5 py-4">
          <h2 className="font-display text-base font-semibold">Recently delivered</h2>
          <Link to="/account/deliveries" className="text-xs text-ink-muted hover:text-ink">
            Delivery library
          </Link>
        </div>
        {loading ? (
          <div className="grid gap-3 p-5 sm:grid-cols-2">
            <Skeleton className="h-20 w-full" />
            <Skeleton className="h-20 w-full" />
          </div>
        ) : data && data.recentProducts.length > 0 ? (
          <ul className="grid gap-3 p-4 sm:grid-cols-2">
            {data.recentProducts.map((item) => (
              <li key={item.id} className="flex items-center gap-3 rounded-xl border border-line p-3">
                <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg bg-surface-alt">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${item.slug}`} className="block truncate text-sm font-medium hover:underline">
                    {item.name}
                  </Link>
                  <p className="text-xs text-ink-muted">Delivered {formatDate(item.deliveredAt)}</p>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <p className="px-5 py-8 text-center text-sm text-ink-muted">Delivered products will appear here.</p>
        )}
      </section>
    </div>
  )
}
