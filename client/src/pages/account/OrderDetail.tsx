import { Link, useParams } from 'react-router-dom'
import { ArrowLeft, Download, LifeBuoy, PackageCheck, Clock } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/data'
import { CopyButton } from '@/components/common/CopyButton'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { Order } from '@/lib/types'

export function AccountOrderDetailPage() {
  const { orderNumber = '' } = useParams()
  const { money } = useStore()
  const { data, loading, error } = useAsync(() => api.get<{ order: Order }>(`/orders/${orderNumber}`), [orderNumber])

  if (loading) {
    return (
      <div className="space-y-4">
        <Skeleton className="h-24 w-full rounded-2xl" />
        <Skeleton className="h-56 w-full rounded-2xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <EmptyState
        title="Order not found"
        description={error ?? 'This order is not available on your account.'}
        action={
          <Button asChild variant="outline">
            <Link to="/account/orders">Back to orders</Link>
          </Button>
        }
      />
    )
  }

  const order = data.order

  return (
    <div>
      <Link to="/account/orders" className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> All orders
      </Link>

      <header className="mt-4 flex flex-wrap items-start justify-between gap-4">
        <div>
          <p className="eyebrow">Order</p>
          <h1 className="mt-1.5 font-display text-2xl font-semibold tracking-tight">{order.orderNumber}</h1>
          <p className="mt-1 text-xs text-ink-muted">Placed {formatDate(order.createdAt, true)}</p>
        </div>
        <div className="flex items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
        </div>
      </header>

      {order.paymentStatus === 'UNPAID' ? (
        <div className="mt-5 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-[15px] leading-relaxed text-amber-400">
          Payment is awaiting confirmation. Quote <strong>{order.orderNumber}</strong> when you pay — delivery details appear here once our team confirms it.
        </div>
      ) : null}

      <section className="mt-6 rounded-2xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-3.5">
          <h2 className="font-display text-[15px] font-semibold">Items & delivery</h2>
        </div>
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="p-5">
              <div className="flex flex-wrap items-start justify-between gap-3">
                <div className="flex min-w-0 gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-alt">
                    {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0">
                    <Link to={`/product/${item.productSlug}`} className="text-sm font-medium hover:underline">
                      {item.name}
                    </Link>
                    <p className="text-xs text-ink-muted">
                      Qty {item.quantity}
                      {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                    </p>
                  </div>
                </div>
                <div className="text-right text-sm">
                  <p className="font-medium">{money(item.totalCents)}</p>
                  <p className="mt-0.5 text-xs">
                    {item.fulfilled ? (
                      <span className="inline-flex items-center gap-1 text-emerald-400"><PackageCheck className="h-3 w-3" /> Delivered</span>
                    ) : (
                      <span className="inline-flex items-center gap-1 text-amber-400"><Clock className="h-3 w-3" /> Pending</span>
                    )}
                  </p>
                </div>
              </div>

              {item.delivery ? (
                <div className="mt-3 rounded-xl border border-line bg-surface-alt/70 p-3.5">
                  <div className="flex items-center justify-between gap-2">
                    <p className="text-xs font-medium tracking-[0.01em] text-ink-faint">Delivery details</p>
                    {item.delivery.payload ? <CopyButton value={item.delivery.payload} /> : null}
                  </div>
                  {item.delivery.payload ? (
                    <pre className="mt-2 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-surface p-3 text-xs text-ink">{item.delivery.payload}</pre>
                  ) : null}
                  {item.delivery.instructions ? <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-ink-muted">{item.delivery.instructions}</p> : null}
                  {item.delivery.fileId ? (
                    <a href={`/api/deliveries/${item.delivery.fileId}/file`} className="mt-2 inline-flex items-center gap-1.5 text-xs underline underline-offset-4">
                      <Download className="h-3.5 w-3.5" /> {item.delivery.fileName ?? 'Download attachment'}
                    </a>
                  ) : null}
                  <p className="mt-2 text-xs text-ink-faint">Delivered {formatDate(item.delivery.deliveredAt, true)} — keep these details private.</p>
                </div>
              ) : null}
            </li>
          ))}
        </ul>
        <div className="border-t border-line px-5 py-4">
          <dl className="ml-auto max-w-xs space-y-2 text-sm">
            <div className="flex justify-between">
              <dt className="text-ink-muted">Subtotal</dt>
              <dd>{money(order.subtotalCents)}</dd>
            </div>
            {order.discountCents > 0 ? (
              <div className="flex justify-between text-emerald-400">
                <dt>Discount</dt>
                <dd>−{money(order.discountCents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-line pt-2">
              <dt className="font-medium">Total</dt>
              <dd className="font-display font-semibold">{money(order.totalCents)}</dd>
            </div>
          </dl>
        </div>
      </section>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-line bg-surface p-4">
        <p className="text-xs text-ink-muted">
          Something wrong with this order? Reference <strong className="text-ink">{order.orderNumber}</strong> in your ticket.
        </p>
        <Button asChild size="sm" variant="outline">
          <Link to={`/account/support?order=${order.orderNumber}`}>
            <LifeBuoy className="h-3.5 w-3.5" /> Get help
          </Link>
        </Button>
      </div>
    </div>
  )
}
