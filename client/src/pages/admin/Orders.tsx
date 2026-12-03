import { useState } from 'react'
import { Link, useSearchParams } from 'react-router-dom'
import { ChevronRight, Search } from 'lucide-react'
import { api, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, Pagination, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { Input } from '@/components/ui/form'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { cn, formatDate, titleCase } from '@/lib/utils'
import type { Order, OrderStatus, Pagination as PaginationType } from '@/lib/types'

const STATUSES: OrderStatus[] = [
  'PENDING_PAYMENT',
  'PAID',
  'PROCESSING',
  'AWAITING_MANUAL_FULFILMENT',
  'FULFILLED',
  'COMPLETED',
  'CANCELLED',
  'REFUNDED',
]

type AdminOrderRow = Order & {
  itemCount: number
  fulfilledCount: number
  totalItems: number
  user: { id: string; name: string; email: string } | null
}

export function AdminOrdersPage() {
  const { money } = useStore()
  const [params, setParams] = useSearchParams()
  const [searchDraft, setSearchDraft] = useState(params.get('search') ?? '')
  const page = Math.max(1, Number.parseInt(params.get('page') ?? '1', 10) || 1)
  const status = params.get('status') ?? ''
  const search = params.get('search') ?? ''

  const { data, loading } = useAsync(
    () =>
      api.get<{ orders: AdminOrderRow[]; statusCounts: Record<string, number>; pagination: PaginationType }>(
        `/admin/orders${query({ page, status, search })}`,
      ),
    [page, status, search],
  )

  const setParam = (changes: Record<string, string>) => {
    const next = new URLSearchParams(params)
    for (const [key, value] of Object.entries(changes)) {
      if (value) next.set(key, value)
      else next.delete(key)
    }
    if (!('page' in changes)) next.delete('page')
    setParams(next, { replace: true })
  }

  const counts = data?.statusCounts ?? {}

  return (
    <div className="space-y-5">
      <AdminPageHeader title="Orders" description="Confirm payments, fulfil items manually and keep customers informed." />

      <div className="flex gap-1.5 overflow-x-auto pb-1 no-scrollbar">
        <button
          type="button"
          onClick={() => setParam({ status: '' })}
          className={cn(
            'shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors',
            !status ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink-muted hover:text-ink',
          )}
        >
          All orders
        </button>
        {STATUSES.map((value) => (
          <button
            key={value}
            type="button"
            onClick={() => setParam({ status: value })}
            className={cn(
              'shrink-0 rounded-full border px-3 py-1.5 text-xs transition-colors',
              status === value ? 'border-brand bg-brand text-white' : 'border-line bg-surface text-ink-muted hover:text-ink',
            )}
          >
            {titleCase(value)} {counts[value] ? <span className="ml-1 text-xs opacity-70">{counts[value]}</span> : null}
          </button>
        ))}
      </div>

      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-line bg-surface p-3">
        <form
          className="flex flex-1 items-center gap-2"
          onSubmit={(event) => {
            event.preventDefault()
            setParam({ search: searchDraft.trim() })
          }}
        >
          <div className="relative max-w-xs flex-1">
            <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-ink-faint" aria-hidden />
            <Input value={searchDraft} onChange={(event) => setSearchDraft(event.target.value)} placeholder="Order number, email or name…" className="pl-9" />
          </div>
          <Button type="submit" variant="subtle" size="sm">
            Search
          </Button>
        </form>
        <span className="ml-auto text-xs text-ink-faint">{data?.pagination.total ?? 0} orders</span>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        {loading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, index) => (
              <Skeleton key={index} className="h-14 w-full" />
            ))}
          </div>
        ) : data && data.orders.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Customer</Th>
                <Th>Status</Th>
                <Th className="text-right">Items</Th>
                <Th className="text-right">Total</Th>
                <Th />
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <Td>
                    <Link to={`/admin/orders/${order.orderNumber}`} className="font-medium hover:underline">
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-ink-faint">{formatDate(order.createdAt, true)}</p>
                  </Td>
                  <Td>
                    <p className="text-sm">{order.customerName}</p>
                    <p className="text-xs text-ink-faint">{order.email}</p>
                    {order.isGuest ? <Badge tone="outline" className="mt-1">Guest</Badge> : null}
                  </Td>
                  <Td>
                    <div className="flex flex-wrap items-center gap-1.5">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                      {order.isDemo ? <Badge tone="outline">Demo</Badge> : null}
                    </div>
                  </Td>
                  <Td className="text-right text-xs tabular-nums">
                    {order.fulfilledCount}/{order.totalItems}
                  </Td>
                  <Td className="text-right text-sm tabular-nums">{money(order.totalCents)}</Td>
                  <Td className="text-right">
                    <Button asChild variant="ghost" size="icon-sm" aria-label={`Open ${order.orderNumber}`}>
                      <Link to={`/admin/orders/${order.orderNumber}`}>
                        <ChevronRight className="h-4 w-4" />
                      </Link>
                    </Button>
                  </Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-12 text-center text-sm text-ink-muted">No orders match this filter.</p>
        )}
      </div>

      {data ? <Pagination page={data.pagination.page} pages={data.pagination.pages} onChange={(next) => setParam({ page: String(next) })} /> : null}
    </div>
  )
}
