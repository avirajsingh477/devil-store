import { useState } from 'react'
import { api, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Skeleton, Table, Td, Th } from '@/components/ui/data'
import { Select } from '@/components/ui/select'
import { AdminPageHeader, StatCard } from '@/components/admin/AdminBits'
import { TrendChart } from '@/components/admin/TrendChart'
import { cn, titleCase } from '@/lib/utils'
import type { OrderStatus } from '@/lib/types'

type AnalyticsPayload = {
  days: number
  series: { date: string; revenueCents: number; orders: number }[]
  revenueCents: number
  newCustomers: number
  ordersByStatus: { status: OrderStatus; count: number }[]
  topProducts: { productId: string | null; name: string; quantity: number; revenueCents: number }[]
  revenueByCategory: { name: string; revenueCents: number }[]
}

export function AdminAnalyticsPage() {
  const { money } = useStore()
  const [days, setDays] = useState('30')
  const { data, loading } = useAsync(() => api.get<AnalyticsPayload>(`/admin/analytics${query({ days })}`), [days])

  if (loading || !data) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-52 w-full rounded-xl" />
        <Skeleton className="h-64 w-full rounded-xl" />
      </div>
    )
  }

  const totalOrders = data.series.reduce((sum, point) => sum + point.orders, 0)
  const averageOrder = totalOrders > 0 ? Math.round(data.revenueCents / totalOrders) : 0
  const categoryTotal = data.revenueByCategory.reduce((sum, row) => sum + row.revenueCents, 0)

  return (
    <div className="space-y-5">
      <AdminPageHeader
        title="Analytics"
        description="Confirmed revenue and volumes for the selected period. Demo orders are included when flagged."
        actions={
          <div className="w-40">
            <Select
              value={days}
              onValueChange={setDays}
              options={[
                { value: '7', label: 'Last 7 days' },
                { value: '30', label: 'Last 30 days' },
                { value: '90', label: 'Last 90 days' },
                { value: '365', label: 'Last 12 months' },
              ]}
              aria-label="Period"
            />
          </div>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Confirmed revenue" value={money(data.revenueCents)} hint={`${data.days} day window`} tone="positive" />
        <StatCard label="Orders" value={totalOrders} hint="Placed in the window" />
        <StatCard label="Average order" value={money(averageOrder)} hint="Confirmed revenue ÷ orders" />
        <StatCard label="New customers" value={data.newCustomers} />
      </div>

      <div className="rounded-xl border border-line bg-surface p-4">
        <TrendChart data={data.series} format={money} label={`Revenue · last ${data.days} days`} height={220} />
      </div>

      <div className="grid gap-4 xl:grid-cols-2">
        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Revenue by category</h2>
          {data.revenueByCategory.length > 0 ? (
            <ul className="mt-3 space-y-3">
              {data.revenueByCategory.map((row) => {
                const share = categoryTotal > 0 ? Math.round((row.revenueCents / categoryTotal) * 100) : 0
                return (
                  <li key={row.name}>
                    <div className="flex items-center justify-between gap-3 text-sm">
                      <span className="truncate text-ink">{row.name}</span>
                      <span className="shrink-0 tabular-nums text-ink-muted">{money(row.revenueCents)}</span>
                    </div>
                    <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-surface-sunken">
                      <div className={cn('h-full rounded-full bg-brand')} style={{ width: `${share}%` }} />
                    </div>
                  </li>
                )
              })}
            </ul>
          ) : (
            <p className="mt-3 text-sm text-ink-muted">No paid orders in this period.</p>
          )}
        </section>

        <section className="rounded-xl border border-line bg-surface p-4">
          <h2 className="font-display text-[15px] font-semibold">Orders by status</h2>
          <ul className="mt-3 space-y-2">
            {data.ordersByStatus.map((row) => (
              <li key={row.status} className="flex items-center justify-between gap-3 text-sm">
                <span className="text-ink-muted">{titleCase(row.status)}</span>
                <span className="tabular-nums">{row.count}</span>
              </li>
            ))}
            {data.ordersByStatus.length === 0 ? <li className="text-sm text-ink-muted">No orders yet.</li> : null}
          </ul>
        </section>
      </div>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-display text-[15px] font-semibold">Top products</h2>
        </div>
        {data.topProducts.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th className="text-right">Units</Th>
                <Th className="text-right">Revenue</Th>
              </tr>
            </thead>
            <tbody>
              {data.topProducts.map((product) => (
                <tr key={`${product.productId}-${product.name}`}>
                  <Td>{product.name}</Td>
                  <Td className="text-right tabular-nums">{product.quantity}</Td>
                  <Td className="text-right tabular-nums">{money(product.revenueCents)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-ink-muted">No product revenue in this period.</p>
        )}
      </section>
    </div>
  )
}
