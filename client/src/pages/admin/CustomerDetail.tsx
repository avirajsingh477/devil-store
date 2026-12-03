import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Mail, ShieldOff } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { AdminPageHeader, StatCard } from '@/components/admin/AdminBits'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { TicketStatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { OrderStatus, PaymentStatus } from '@/lib/types'

type CustomerDetailPayload = {
  customer: {
    id: string
    name: string
    email: string
    role: string
    status: 'ACTIVE' | 'SUSPENDED'
    suspendedReason: string | null
    emailVerified: boolean
    phone: string | null
    createdAt: string
    orderCount: number
    totalSpentCents: number
  }
  orders: {
    id: string
    orderNumber: string
    status: OrderStatus
    paymentStatus: PaymentStatus
    totalCents: number
    createdAt: string
    itemCount: number
  }[]
  tickets: { ticketNumber: string; subject: string; status: string; updatedAt: string }[]
}

export function AdminCustomerDetailPage() {
  const { id = '' } = useParams()
  const { money } = useStore()
  const { data, loading, error } = useAsync(() => api.get<CustomerDetailPayload>(`/admin/customers/${id}`), [id])

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-10 w-56" />
        <Skeleton className="h-32 w-full rounded-xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Customer not found"
        description={error ?? 'This account is not available.'}
        action={
          <Button asChild variant="outline">
            <Link to="/admin/customers">Back to customers</Link>
          </Button>
        }
      />
    )
  }

  const { customer } = data

  return (
    <div className="space-y-5">
      <Link to="/admin/customers" className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Customers
      </Link>

      <AdminPageHeader
        breadcrumb="Customer"
        title={customer.name}
        description={`${customer.email} · joined ${formatDate(customer.createdAt)}`}
        actions={
          <>
            <Button asChild variant="outline" size="sm">
              <a href={`mailto:${customer.email}`}>
                <Mail className="h-3.5 w-3.5" /> Email
              </a>
            </Button>
            {['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(customer.role) ? null : (
              <Button asChild variant="ghost" size="sm" className="text-brand">
                <Link to="/admin/customers">
                  <ShieldOff className="h-3.5 w-3.5" /> Manage access
                </Link>
              </Button>
            )}
          </>
        }
      />

      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={customer.status === 'ACTIVE' ? 'success' : 'danger'}>{customer.status === 'ACTIVE' ? 'Active' : 'Suspended'}</Badge>
        {['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER'].includes(customer.role) ? <Badge tone="info">Administrator</Badge> : null}
        <Badge tone={customer.emailVerified ? 'outline' : 'warning'}>{customer.emailVerified ? 'Email verified' : 'Email unverified'}</Badge>
        {customer.suspendedReason ? <span className="text-xs text-ink-muted">{customer.suspendedReason}</span> : null}
      </div>

      <div className="grid gap-3 sm:grid-cols-3">
        <StatCard label="Orders" value={customer.orderCount} />
        <StatCard label="Total spent" value={money(customer.totalSpentCents)} tone="positive" />
        <StatCard label="Phone" value={customer.phone ?? '—'} />
      </div>

      <section className="overflow-hidden rounded-xl border border-line bg-surface">
        <div className="border-b border-line px-4 py-3">
          <h2 className="font-display text-[15px] font-semibold">Orders</h2>
        </div>
        {data.orders.length > 0 ? (
          <Table>
            <thead>
              <tr>
                <Th>Order</Th>
                <Th>Status</Th>
                <Th className="text-right">Items</Th>
                <Th className="text-right">Total</Th>
              </tr>
            </thead>
            <tbody>
              {data.orders.map((order) => (
                <tr key={order.id}>
                  <Td>
                    <Link to={`/admin/orders/${order.orderNumber}`} className="font-medium hover:underline">
                      {order.orderNumber}
                    </Link>
                    <p className="text-xs text-ink-faint">{formatDate(order.createdAt)}</p>
                  </Td>
                  <Td>
                    <div className="flex flex-wrap gap-1.5">
                      <OrderStatusBadge status={order.status} />
                      <PaymentStatusBadge status={order.paymentStatus} />
                    </div>
                  </Td>
                  <Td className="text-right text-xs tabular-nums">{order.itemCount}</Td>
                  <Td className="text-right text-sm tabular-nums">{money(order.totalCents)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
        ) : (
          <p className="px-4 py-8 text-center text-sm text-ink-muted">This customer has no orders.</p>
        )}
      </section>

      {data.tickets.length > 0 ? (
        <section className="overflow-hidden rounded-xl border border-line bg-surface">
          <div className="border-b border-line px-4 py-3">
            <h2 className="font-display text-[15px] font-semibold">Support tickets</h2>
          </div>
          <ul className="divide-y divide-line">
            {data.tickets.map((ticket) => (
              <li key={ticket.ticketNumber} className="flex flex-wrap items-center justify-between gap-2 px-4 py-3">
                <div>
                  <p className="text-sm font-medium">{ticket.subject}</p>
                  <p className="text-xs text-ink-faint">{ticket.ticketNumber} · updated {formatDate(ticket.updatedAt)}</p>
                </div>
                <TicketStatusBadge status={ticket.status} />
              </li>
            ))}
          </ul>
        </section>
      ) : null}
    </div>
  )
}
