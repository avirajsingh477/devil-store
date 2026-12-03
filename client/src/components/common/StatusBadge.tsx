import { Badge } from '@/components/ui/data'
import { titleCase } from '@/lib/utils'
import type { OrderStatus, PaymentStatus } from '@/lib/types'

const orderTones: Record<OrderStatus, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  PENDING_PAYMENT: 'warning',
  PAID: 'info',
  PROCESSING: 'info',
  AWAITING_MANUAL_FULFILMENT: 'warning',
  FULFILLED: 'success',
  COMPLETED: 'success',
  CANCELLED: 'neutral',
  REFUNDED: 'danger',
}

const paymentTones: Record<PaymentStatus, 'neutral' | 'success' | 'warning' | 'danger' | 'info'> = {
  UNPAID: 'warning',
  AUTHORIZED: 'info',
  PAID: 'success',
  REFUNDED: 'danger',
  FAILED: 'danger',
}

export function OrderStatusBadge({ status }: { status: OrderStatus }) {
  return <Badge tone={orderTones[status]}>{titleCase(status)}</Badge>
}

export function PaymentStatusBadge({ status }: { status: PaymentStatus }) {
  return <Badge tone={paymentTones[status]}>{titleCase(status)}</Badge>
}

const ticketTones: Record<string, 'neutral' | 'success' | 'warning' | 'info'> = {
  OPEN: 'warning',
  PENDING: 'neutral',
  CUSTOMER_REPLY: 'info',
  RESOLVED: 'success',
  CLOSED: 'neutral',
}

export function TicketStatusBadge({ status }: { status: string }) {
  return <Badge tone={ticketTones[status] ?? 'neutral'}>{titleCase(status)}</Badge>
}
