import { useState } from 'react'
import { Link } from 'react-router-dom'
import { CreditCard, ExternalLink } from 'lucide-react'
import { api, errorMessage, query } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Skeleton, Table, Td, Th } from '@/components/ui/data'
import { AdminPageHeader } from '@/components/admin/AdminBits'
import { formatDate } from '@/lib/utils'
import type { FamTransaction, Pagination } from '@/lib/types'

const STATUS_TONES: Record<string, 'success' | 'warning' | 'danger' | 'neutral'> = {
  SUCCESS: 'success',
  PENDING: 'warning',
  FAILED: 'danger',
  EXPIRED: 'neutral',
  CANCELLED: 'neutral',
}

function inr(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(
    paise / 100,
  )
}

export function AdminPaymentsPage() {
  const [page, setPage] = useState(1)
  const { data, loading, error } = useAsync(
    () => api.get<{ transactions: FamTransaction[]; pagination: Pagination }>(`/admin/payments/fam/transactions${query({ page })}`),
    [page],
  )

  return (
    <div className="space-y-5">
      <AdminPageHeader
        breadcrumb="Sales → Payments"
        title="FAM Gateway transactions"
        description="Every hosted checkout session created by the store, with the gateway's own status. No credentials or card data appear here."
        actions={
          <Button asChild variant="outline" size="sm">
            <Link to="/admin/settings/payment-gateways">
              <ExternalLink className="h-3.5 w-3.5" /> Gateway configuration
            </Link>
          </Button>
        }
      />

      {loading ? (
        <Skeleton className="h-72 w-full rounded-xl" />
      ) : error ? (
        <div className="rounded-xl border border-brand/25 bg-brand-soft p-5 text-sm text-brand">{errorMessage(error)}</div>
      ) : (data?.transactions.length ?? 0) === 0 ? (
        <EmptyState
          icon={<CreditCard className="h-5 w-5" />}
          title="No FAM Gateway transactions yet"
          description="Sessions appear here as soon as a customer chooses FAM Gateway at checkout."
          action={
            <Button asChild variant="outline">
              <Link to="/admin/settings/payment-gateways">Configure the gateway</Link>
            </Button>
          }
        />
      ) : (
        <div className="overflow-hidden rounded-xl border border-line bg-surface">
          <Table>
            <thead>
              <tr>
                <Th>Transaction</Th>
                <Th>Order</Th>
                <Th>Amount</Th>
                <Th>Status</Th>
                <Th>Customer reference</Th>
                <Th>Gateway response</Th>
                <Th>Created</Th>
              </tr>
            </thead>
            <tbody>
              {data?.transactions.map((transaction) => (
                <tr key={transaction.id}>
                  <Td>
                    <p className="font-mono text-xs">{transaction.transactionId ?? transaction.utr ?? transaction.gatewayOrderId}</p>
                    <p className="mt-0.5 text-[11px] text-ink-faint">{transaction.gatewayOrderId}</p>
                  </Td>
                  <Td>
                    {transaction.orderId ? (
                      <Link
                        to={`/admin/orders/${transaction.orderId}`}
                        className="text-[13px] font-medium underline-offset-4 hover:underline"
                      >
                        {transaction.orderNumber}
                      </Link>
                    ) : (
                      <span className="text-[13px]">{transaction.orderNumber}</span>
                    )}
                  </Td>
                  <Td>
                    <p className="text-[13px] tabular-nums">{inr(transaction.amountInrPaise)}</p>
                    <p className="text-[11px] text-ink-faint tabular-nums">
                      {(transaction.amountCents / 100).toFixed(2)} {transaction.currency}
                    </p>
                  </Td>
                  <Td>
                    <Badge tone={STATUS_TONES[transaction.status] ?? 'neutral'}>{transaction.status}</Badge>
                  </Td>
                  <Td className="text-[13px] text-ink-muted">{transaction.customerRef ?? '—'}</Td>
                  <Td className="text-[13px] text-ink-muted">{transaction.gatewayStatus ?? '—'}</Td>
                  <Td className="whitespace-nowrap text-xs text-ink-muted">{formatDate(transaction.createdAt, true)}</Td>
                </tr>
              ))}
            </tbody>
          </Table>
          <div className="flex items-center justify-between gap-3 border-t border-line px-4 py-3 text-xs text-ink-muted">
            <span>
              Page {data?.pagination.page} of {data?.pagination.pages} · {data?.pagination.total} sessions
            </span>
            <div className="flex gap-2">
              <Button variant="outline" size="sm" disabled={(data?.pagination.page ?? 1) <= 1} onClick={() => setPage((p) => Math.max(1, p - 1))}>
                Previous
              </Button>
              <Button
                variant="outline"
                size="sm"
                disabled={(data?.pagination.page ?? 1) >= (data?.pagination.pages ?? 1)}
                onClick={() => setPage((p) => p + 1)}
              >
                Next
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}
