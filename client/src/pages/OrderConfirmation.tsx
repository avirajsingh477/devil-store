import { useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import { toast } from 'sonner'
import { CalendarDays, CheckCircle2, ClipboardCopy, Clock, Download, Mail, PackageCheck, PackageSearch } from 'lucide-react'
import { api } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Separator, Skeleton } from '@/components/ui/data'
import { OrderStatusBadge, PaymentStatusBadge } from '@/components/common/StatusBadge'
import { formatDate } from '@/lib/utils'
import type { Order } from '@/lib/types'

export function OrderConfirmationPage() {
  const { orderNumber = '' } = useParams()
  const { money } = useStore()
  const { data, loading, error } = useAsync(() => api.get<{ order: Order }>(`/orders/${orderNumber}`), [orderNumber])

  if (loading) {
    return (
      <div className="container max-w-3xl space-y-4 py-14">
        <Skeleton className="h-28 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (error || !data) {
    return (
      <div className="container max-w-2xl py-20">
        <EmptyState
          icon={<PackageSearch className="h-5 w-5" />}
          title="We couldn’t load that order"
          description={error ?? 'Check the order number, or sign in if the order belongs to your account.'}
          action={
            <div className="flex gap-2">
              <Button asChild variant="outline">
                <Link to="/login">Sign in</Link>
              </Button>
              <Button asChild>
                <Link to="/support">Contact support</Link>
              </Button>
            </div>
          }
        />
      </div>
    )
  }

  const order = data.order
  const awaitingPayment = order.paymentStatus === 'UNPAID'
  const delivered = order.items.filter((item) => item.delivery)

  return (
    <div className="container max-w-3xl py-10 sm:py-14">
      <div className="rounded-2xl border border-line bg-surface p-6 sm:p-8">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div>
            <span className="inline-flex items-center gap-2 rounded-full border border-line bg-surface-alt px-3 py-1 text-xs font-medium tracking-[0.01em] text-ink-muted">
              {order.paymentStatus === 'PAID' ? <PackageCheck className="h-3.5 w-3.5" /> : <Clock className="h-3.5 w-3.5" />}
              {order.paymentStatus === 'PAID' ? 'Payment confirmed' : 'Order received'}
            </span>
            <h1 className="mt-3 font-display text-2xl font-semibold tracking-tight sm:text-3xl">
              {awaitingPayment ? 'Thanks — your order is reserved' : 'Your order is in progress'}
            </h1>
            <p className="mt-2 max-w-lg text-[15px] leading-relaxed text-ink-muted">
              {awaitingPayment
                ? 'We’ve saved your order. Complete the payment using the instructions below and our team will confirm it, then deliver your products.'
                : 'Payment is confirmed. Delivery details appear below as soon as each item is fulfilled.'}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xs tracking-[0.01em] text-ink-faint">Order</p>
            <p className="font-display text-lg font-semibold">{order.orderNumber}</p>
            <p className="mt-1 text-xs text-ink-muted">{formatDate(order.createdAt, true)}</p>
          </div>
        </div>

        <div className="mt-5 flex flex-wrap items-center gap-2">
          <OrderStatusBadge status={order.status} />
          <PaymentStatusBadge status={order.paymentStatus} />
          {order.isDemo ? <Badge tone="outline">Demo order</Badge> : null}
        </div>

        {awaitingPayment && order.paymentProvider === 'fam' ? (
          <div className="mt-6 rounded-xl border border-brand/25 bg-brand-soft p-4 text-sm">
            <p className="font-medium text-ink">Payment pending</p>
            <p className="mt-1 leading-relaxed text-ink-muted">
              This order is waiting for FAM Gateway to confirm your UPI payment. You can reopen the secure checkout below —
              your order is only marked paid after the gateway verifies it.
            </p>
            <Button asChild size="sm" className="mt-3">
              <Link to={`/pay/${order.orderNumber}`}>Continue payment</Link>
            </Button>
          </div>
        ) : null}

        {awaitingPayment && order.paymentProvider !== 'fam' ? (
          <div className="mt-6 rounded-xl border border-amber-500/25 bg-amber-500/10 p-4 text-sm text-amber-400">
            <p className="font-medium">Payment instructions</p>
            <p className="mt-1 leading-relaxed">
              Quote order <strong>{order.orderNumber}</strong> when you pay. Our team confirms the payment manually — you’ll receive an email
              and your delivery details will appear here and in your account.
            </p>
          </div>
        ) : null}

        <div className="mt-6 rounded-xl border border-line bg-surface-alt/60 p-4">
          <p className="flex items-center gap-2 text-xs text-ink-muted">
            <Mail className="h-3.5 w-3.5" /> A copy of this order was sent to {order.email}.
          </p>
        </div>
      </div>


      <div className="mt-6 rounded-2xl border border-line bg-surface">
        <div className="border-b border-line px-5 py-4">
          <h2 className="font-display text-base font-semibold">Items</h2>
        </div>
        <ul className="divide-y divide-line">
          {order.items.map((item) => (
            <li key={item.id} className="p-5">
              <div className="flex gap-4">
                <div className="h-16 w-16 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-alt">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                </div>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div>
                      {item.productSlug ? (
                        <Link to={`/product/${item.productSlug}`} className="font-display text-[15px] font-medium hover:underline">
                          {item.name}
                        </Link>
                      ) : (
                        <p className="font-display text-[15px] font-medium">{item.name}</p>
                      )}
                      <p className="mt-0.5 text-xs text-ink-muted">
                        Qty {item.quantity}
                        {item.variantLabel ? ` · ${item.variantLabel}` : ''}
                      </p>
                    </div>
                    <div className="text-right">
                      <p className="text-sm font-medium">{money(item.totalCents)}</p>
                      <p className="mt-1 text-xs">
                        {item.fulfilled ? (
                          <span className="inline-flex items-center gap-1 text-emerald-400">
                            <CheckCircle2 className="h-3 w-3" /> Delivered
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-amber-400">
                            <Clock className="h-3 w-3" /> Awaiting delivery
                          </span>
                        )}
                      </p>
                    </div>
                  </div>

                  {item.delivery ? (
                    <div className="mt-3 rounded-xl border border-line bg-surface-alt/70 p-3.5">
                      <div className="flex items-center justify-between gap-2">
                        <p className="text-xs font-medium tracking-[0.01em] text-ink-faint">Delivery details</p>
                        {item.delivery.payload ? (
                          <CopyButton value={item.delivery.payload} />
                        ) : null}
                      </div>
                      {item.delivery.payload ? (
                        <pre className="mt-2 max-h-40 overflow-auto whitespace-pre-wrap break-all rounded-lg bg-surface p-3 text-xs text-ink">{item.delivery.payload}</pre>
                      ) : null}
                      {item.delivery.instructions ? (
                        <p className="mt-2 whitespace-pre-line text-xs leading-relaxed text-ink-muted">{item.delivery.instructions}</p>
                      ) : null}
                      {item.delivery.fileId ? (
                        <a
                          href={`/api/deliveries/${item.delivery.fileId}/file`}
                          className="mt-2 inline-flex items-center gap-1.5 text-xs text-ink underline underline-offset-4"
                        >
                          <Download className="h-3.5 w-3.5" /> Download {item.delivery.fileName ?? 'attachment'}
                        </a>
                      ) : null}
                    </div>
                  ) : null}
                </div>
              </div>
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
                <dt>Discount {order.couponCode ? `(${order.couponCode})` : ''}</dt>
                <dd>−{money(order.discountCents)}</dd>
              </div>
            ) : null}
            <div className="flex justify-between border-t border-line pt-2">
              <dt className="font-medium">Total</dt>
              <dd className="font-display text-base font-semibold">{money(order.totalCents)}</dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="mt-6 grid gap-4 sm:grid-cols-2">
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="flex items-center gap-2 font-display text-[15px] font-semibold">
            <CalendarDays className="h-4 w-4 text-ink-muted" /> Timeline
          </h2>
          <ol className="mt-3 space-y-3">
            {order.timeline.map((event) => (
              <li key={event.label} className="flex items-start gap-3 text-sm">
                <span className={`mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full ${event.at ? 'bg-brand' : 'bg-line-strong'}`} aria-hidden />
                <div>
                  <p className={event.at ? 'text-ink' : 'text-ink-faint'}>{event.label}</p>
                  {event.at ? <p className="text-xs text-ink-faint">{formatDate(event.at, true)}</p> : null}
                </div>
              </li>
            ))}
          </ol>
        </div>
        <div className="rounded-2xl border border-line bg-surface p-5">
          <h2 className="font-display text-[15px] font-semibold">Need anything?</h2>
          <p className="mt-2 text-[15px] leading-relaxed text-ink-muted">
            {delivered.length > 0
              ? 'Keep your delivery details private. If something looks wrong, contact support and we’ll sort it out.'
              : 'Delivery is handled by our team. If it takes longer than expected, open a ticket and quote your order number.'}
          </p>
          <Separator className="my-4" />
          <div className="flex flex-wrap gap-2">
            <Button asChild size="sm" variant="outline">
              <Link to="/support">Contact support</Link>
            </Button>
            <Button asChild size="sm" variant="ghost">
              <Link to="/account/orders">My orders</Link>
            </Button>
          </div>
        </div>
      </div>
    </div>
  )
}

function CopyButton({ value }: { value: string }) {
  const [copied, setCopied] = useState(false)
  return (
    <button
      type="button"
      onClick={async () => {
        try {
          await navigator.clipboard.writeText(value)
          setCopied(true)
          toast.success('Copied')
          window.setTimeout(() => setCopied(false), 1600)
        } catch {
          toast.error('Could not copy. Select the text manually.')
        }
      }}
      className="inline-flex items-center gap-1.5 rounded-lg border border-line px-2 py-1 text-xs text-ink-muted transition-colors hover:border-brand/40 hover:text-ink"
    >
      <ClipboardCopy className="h-3 w-3" /> {copied ? 'Copied' : 'Copy'}
    </button>
  )
}
