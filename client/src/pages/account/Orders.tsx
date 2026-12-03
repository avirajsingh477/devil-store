import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ChevronRight, Package } from 'lucide-react'
import { api, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { EmptyState, Pagination, Skeleton } from '@/components/ui/data'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { Order, Pagination as PaginationType } from '@/lib/types'

export function AccountOrdersPage() {
  const { money } = useStore()
  const [page, setPage] = useState(1)
  const { data, loading } = useAsync(() => api.get<{ orders: Order[]; pagination: PaginationType }>(`/account/orders${query({ page })}`), [page])

  return (
    <div>
      <header>
        <p className="eyebrow">Orders</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">Your orders</h1>
        <p className="mt-1.5 text-sm text-ink-muted">Every order, payment status and delivery in one timeline.</p>
      </header>

      <div className="mt-6">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : data && data.orders.length > 0 ? (
          <ul className="space-y-3">
            {data.orders.map((order) => (
              <li key={order.id}>
                <Link
                  to={`/account/orders/${order.orderNumber}`}
                  className="group flex flex-col gap-3 rounded-2xl border border-line bg-surface p-4 transition-all hover:border-line-strong hover:shadow-panel sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="min-w-0">
                    <div className="flex flex-wrap items-center gap-2">
                      <p className="font-display text-[15px] font-semibold">{order.orderNumber}</p>
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                      {order.isDemo ? <span className="text-xs text-ink-faint">Demo</span> : null}
                    </div>
                    <p className="mt-1 text-xs text-ink-muted">
                      {formatDate(order.createdAt, true)} · {order.items.length} item{order.items.length === 1 ? '' : 's'} ·{' '}
                      {order.items.filter((item) => item.fulfilled).length} delivered
                    </p>
                    <div className="mt-2 flex -space-x-2">
                      {order.items.slice(0, 4).map((item) => (
                        <span key={item.id} className="h-8 w-8 overflow-hidden rounded-full border-2 border-surface bg-surface-alt">
                          {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                        </span>
                      ))}
                    </div>
                  </div>
                  <div className="flex items-center justify-between gap-4 sm:justify-end">
                    <span className="font-display text-base font-semibold">{money(order.totalCents)}</span>
                    <ChevronRight className="h-4 w-4 text-ink-faint transition-transform group-hover:translate-x-0.5" />
                  </div>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<Package className="h-5 w-5" />}
            title="No orders yet"
            description="When you place an order it will appear here with its delivery details."
            action={
              <Button asChild>
                <Link to="/shop">Browse products</Link>
              </Button>
            }
          />
        )}
      </div>

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={setPage} className="mt-8" /> : null}
    </div>
  )
}
