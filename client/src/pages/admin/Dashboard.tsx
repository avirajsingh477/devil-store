import { Link } from 'react-router-dom'
import { AlertTriangle, ArrowUpRight, ClipboardList, Package, ShoppingBag, Users } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { AdminPageHeader, StatCard } from '@/components/admin/AdminBits'
import { TrendChart } from '@/components/admin/TrendChart'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { OrderStatus } from '@/lib/types'

type DashboardPayload = {
  stats: {
    revenueCents: number
    todayOrders: number
    totalOrders: number
    pendingOrders: number
    awaitingFulfilment: number
    fulfilledOrders: number
    totalCustomers: number
    totalProducts: number
    lowStockCount: number
  }
  series: { date: string; revenueCents: number; orders: number }[]
  ordersByStatus: { status: OrderStatus; count: number }[]
  topProducts: { productId: string | null; name: string; quantity: number; revenueCents: number }[]
  lowStock: { id: string; name: string; slug: string; available: number; lowStockAt: number }[]
  recentOrders: {
    id: string
    orderNumber: string
    customerName: string
    status: OrderStatus
    paymentStatus: 'UNPAID' | 'AUTHORIZED' | 'PAID' | 'REFUNDED' | 'FAILED'
    totalCents: number
    createdAt: string
    isDemo: boolean
  }[]
}

export function AdminDashboardPage() {
  const { money } = useStore()
  const { data, loading } = useAsync(() => api.get<DashboardPayload>('/admin/dashboard'), [])

  if (loading) {
    return (
      <div className="space-y-5">
        <Skeleton className="h-12 w-64" />
        <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {Array.from({ length: 8 }).map((_, index) => (
            <Skeleton key={index} className="h-28 rounded-xl" />
          ))}
        </div>
        <Skeleton className="h-64 rounded-xl" />
      </div>
    )
  }

  if (!data) {
    return <p className="text-sm text-ink-muted">Dashboard data is unavailable. Refresh to try again.</p>
  }

  const { stats } = data
  const totalRevenue = data.series.reduce((sum, point) => sum + point.revenueCents, 0)

  return (
    <div className="space-y-6">
      <AdminPageHeader
        title="Dashboard"
        description="A live view of sales, stock and the fulfilment queue. Figures come straight from the database."
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <Link to="/admin/orders?status=AWAITING_MANUAL_FULFILMENT">
                Fulfilment queue <ArrowUpRight className="h-3.5 w-3.5" />
              </Link>
            </Button>
            <Button asChild size="sm">
              <Link to="/admin/products/new">Add product</Link>
            </Button>
          </>
        }
      />

      <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Paid revenue" value={money(stats.revenueCents)} hint="All confirmed payments" icon={<ShoppingBag className="h-4 w-4" />} />
        <StatCard label="Last 30 days" value={money(totalRevenue)} hint="Confirmed payments in the chart window" />
        <StatCard label="Orders today" value={stats.todayOrders} hint={`${stats.totalOrders} orders all-time`} icon={<ClipboardList className="h-4 w-4" />} />
        <StatCard label="Awaiting fulfilment" value={stats.awaitingFulfilment} hint="Paid orders with undelivered items" tone={stats.awaitingFulfilment > 0 ? 'warning' : 'default'} />
        <StatCard label="Pending payment" value={stats.pendingOrders} hint="Orders not yet confirmed" tone={stats.pendingOrders > 0 ? 'warning' : 'default'} />
        <StatCard label="Fulfilled / completed" value={stats.fulfilledOrders} tone="positive" />
        <StatCard label="Customers" value={stats.totalCustomers} icon={<Users className="h-4 w-4" />} />
        <StatCard label="Products" value={stats.totalProducts} icon={<Package className="h-4 w-4" />} />
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.6fr_1fr]">
        <div className="rounded-xl border border-line bg-surface p-4">
          <TrendChart data={data.series} format={money} label="Revenue · last 30 days" />
        </div>

        <div className="rounded-xl border border-line bg-surface p-4">
          <div className="flex items-center justify-between">
            <h2 className="font-display text-[15px] font-semibold">Orders by status</h2>
            <Link to="/admin/orders" className="text-xs text-ink-muted hover:text-ink">
              Manage
            </Link>
          </div>
          <ul className="mt-3 space-y-2">
            {data.ordersByStatus.map((row) => (
              <li key={row.status} className="flex items-center justify-between gap-3">
                <OrderStatusBadge status={row.status} />
                <span className="text-sm tabular-nums text-ink">{row.count}</span>
              </li>
            ))}
            {data.ordersByStatus.length === 0 ? <li className="text-xs text-ink-faint">No orders yet.</li> : null}
          </ul>
        </div>
      </div>

      <div className="grid gap-4 xl:grid-cols-[1.4fr_1fr]">
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="font-display text-[15px] font-semibold">Recent orders</h2>
            <Link to="/admin/orders" className="text-xs text-ink-muted hover:text-ink">
              All orders
            </Link>
          </div>
          {data.recentOrders.length > 0 ? (
            <Table>
              <thead>
                <tr>
                  <Th>Order</Th>
                  <Th>Customer</Th>
                  <Th>Status</Th>
                  <Th className="text-right">Total</Th>
                </tr>
              </thead>
              <tbody>
                {data.recentOrders.map((order) => (
                  <tr key={order.id}>
                    <Td>
                      <Link to={`/admin/orders/${order.orderNumber}`} className="font-medium hover:underline">
                        {order.orderNumber}
                      </Link>
                      <p className="text-xs text-ink-faint">{formatDate(order.createdAt)}</p>
                    </Td>
                    <Td className="text-xs">{order.customerName}</Td>
                    <Td>
                      <div className="flex flex-wrap items-center gap-1.5">
                        <OrderStatusBadge status={order.status} />
                        <PaymentStatusBadge status={order.paymentStatus} />
                        {order.isDemo ? <Badge tone="outline">Demo</Badge> : null}
                      </div>
                    </Td>
                    <Td className="text-right text-sm">{money(order.totalCents)}</Td>
                  </tr>
                ))}
              </tbody>
            </Table>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-ink-muted">No orders yet.</p>
          )}
        </div>

        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="flex items-center justify-between border-b border-line px-4 py-3">
            <h2 className="flex items-center gap-1.5 font-display text-[15px] font-semibold">
              <AlertTriangle className="h-3.5 w-3.5 text-[#B4822A]" /> Low stock
            </h2>
            <Link to="/admin/inventory" className="text-xs text-ink-muted hover:text-ink">
              Inventory
            </Link>
          </div>
          {data.lowStock.length > 0 ? (
            <ul className="divide-y divide-line">
              {data.lowStock.map((product) => (
                <li key={product.id} className="flex items-center justify-between gap-3 px-4 py-3">
                  <Link to={`/admin/products/${product.id}`} className="min-w-0 truncate text-sm hover:underline">
                    {product.name}
                  </Link>
                  <span className="shrink-0 text-xs tabular-nums text-amber-400">
                    {product.available} left · alert at {product.lowStockAt}
                  </span>
                </li>
              ))}
            </ul>
          ) : (
            <p className="px-4 py-8 text-center text-sm text-ink-muted">Stock levels look healthy.</p>
          )}
        </div>
      </div>

      <div className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-display text-[15px] font-semibold">Top products by revenue</h2>
        </div>
        {data.topProducts.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Product</Th>
                <Th className="text-right">Units</Th>
                <Th className="text-right">Revenue</Th>
                <Th className="text-right">Share</Th>
              </tr>
            </thead>
            <tbody>
              {data.topProducts.map((product) => {
                const share = stats.revenueCents > 0 ? Math.round((product.revenueCents / stats.revenueCents) * 100) : 0
                return (
                  <tr key={`${product.productId}-${product.name}`}>
                    <Td>{product.name}</Td>
                    <Td className="text-right tabular-nums">{product.quantity}</Td>
                    <Td className="text-right tabular-nums">{money(product.revenueCents)}</Td>
                    <Td className="text-right text-xs text-ink-muted">{share}%</Td>
                  </tr>
                )
              })}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-ink-muted">No paid sales yet.</p>
        )}
      </div>
    </div>
  )
}
