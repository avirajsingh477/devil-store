import { useEffect, useMemo, useState } from 'react'
import { Link, useParams } from 'react-router-dom'
import {
  AlertTriangle,
  ArrowLeft,
  BadgeCheck,
  CheckCircle2,
  Clock,
  CreditCard,
  Loader2,
  Lock,
  RefreshCw,
  ShieldCheck,
  XCircle,
} from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Separator, Skeleton } from '@/components/ui/data'
import { cn, formatDate } from '@/lib/utils'
import type { Order } from '@/lib/types'

type FamTransactionView = {
  gatewayOrderId: string
  status: 'PENDING' | 'SUCCESS' | 'FAILED' | 'EXPIRED' | 'CANCELLED' | string
  gatewayStatus: string | null
  amountInrPaise: number
  expiresAt: string | null
  paidAt: string | null
  createdAt: string
  reference: string | null
}

type PaymentPayload = {
  order: Order
  gateway: {
    provider: 'fam'
    label: string
    enabled: boolean
    configured: boolean
    ready: boolean
    environment: 'TEST' | 'PRODUCTION'
    webhookUrl: string
    expectedInrPaise: number | null
    transaction: FamTransactionView | null
    message: string | null
  }
  verification?: string
}

function inr(paise: number) {
  return new Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR', maximumFractionDigits: 2 }).format(paise / 100)
}

const POLL_INTERVAL_MS = 6000
const MAX_POLLS = 50

export function PaymentPage() {
  const { orderNumber = '' } = useParams()
  const { money } = useStore()
  const { data, loading, error } = useAsync(
    () => api.get<PaymentPayload>(`/payments/fam/order/${encodeURIComponent(orderNumber)}`),
    [orderNumber],
  )
  const [payload, setPayload] = useState<PaymentPayload | null>(null)
  const [busy, setBusy] = useState<'session' | 'verify' | null>(null)
  const [actionError, setActionError] = useState('')

  useEffect(() => {
    if (data) setPayload(data)
  }, [data])

  const order = payload?.order
  const gateway = payload?.gateway
  const transaction = gateway?.transaction ?? null
  const paid = order?.paymentStatus === 'PAID'
  const awaitingGateway = Boolean(order && !paid && transaction?.status === 'PENDING' && order.status !== 'CANCELLED')

  // Poll the server, which in turn verifies with FAM. The browser never decides
  // that a payment succeeded.
  useEffect(() => {
    if (!awaitingGateway) return
    let cancelled = false
    let attempts = 0
    const timer = window.setInterval(() => {
      attempts += 1
      if (attempts > MAX_POLLS) {
        window.clearInterval(timer)
        return
      }
      void api
        .post<PaymentPayload>('/payments/fam/verify', { orderNumber })
        .then((next) => {
          if (!cancelled) setPayload(next)
        })
        .catch(() => undefined)
    }, POLL_INTERVAL_MS)
    return () => {
      cancelled = true
      window.clearInterval(timer)
    }
  }, [awaitingGateway, orderNumber])

  const state = useMemo(() => {
    if (!payload || !order || !gateway) return 'idle' as const
    if (paid) return 'success' as const
    if (order.status === 'CANCELLED') return 'cancelled' as const
    if (!gateway.configured || !gateway.ready) return 'unavailable' as const
    if (transaction?.status === 'FAILED') return 'failed' as const
    if (transaction?.status === 'EXPIRED') return 'expired' as const
    if (transaction?.status === 'SUCCESS') return 'verifying' as const
    if (transaction?.status === 'PENDING') return 'pending' as const
    return 'idle' as const
  }, [gateway, order, paid, payload, transaction?.status])

  const inrAmount = transaction?.amountInrPaise ?? gateway?.expectedInrPaise ?? null

  const payNow = async () => {
    if (busy) return
    setBusy('session')
    setActionError('')
    try {
      const next = await api.post<PaymentPayload & { checkoutUrl: string }>('/payments/fam/session', { orderNumber })
      setPayload(next)
      if (next.checkoutUrl) window.location.assign(next.checkoutUrl)
    } catch (sessionError) {
      setActionError(errorMessage(sessionError))
    } finally {
      setBusy(null)
    }
  }

  const checkNow = async () => {
    if (busy) return
    setBusy('verify')
    setActionError('')
    try {
      const next = await api.post<PaymentPayload>('/payments/fam/verify', { orderNumber })
      setPayload(next)
    } catch (verifyError) {
      setActionError(errorMessage(verifyError))
    } finally {
      setBusy(null)
    }
  }

  if (loading) {
    return (
      <div className="container max-w-4xl space-y-4 py-14">
        <Skeleton className="h-40 w-full rounded-2xl" />
        <Skeleton className="h-64 w-full rounded-2xl" />
      </div>
    )
  }

  if (error || !payload || !order || !gateway) {
    return (
      <div className="container max-w-2xl py-20">
        <EmptyState
          icon={<XCircle className="h-5 w-5" />}
          title="We couldn’t load this payment"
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

  const copy = {
    idle: {
      title: 'Complete your payment',
      body: 'You will be redirected to FAM Gateway’s secure hosted UPI checkout. Your order stays pending until the gateway confirms the money arrived.',
    },
    pending: {
      title: 'Awaiting payment confirmation',
      body: 'If you have paid, the gateway will confirm it within a few seconds. Keep this page open — it updates by itself.',
    },
    verifying: {
      title: 'Verifying with FAM Gateway',
      body: 'The gateway reported a payment. We are confirming it server-side before releasing your order.',
    },
    success: {
      title: 'Payment confirmed',
      body: 'FAM Gateway verified your payment server-side. Your order is now paid and delivery has started.',
    },
    failed: {
      title: 'Payment failed',
      body: 'The gateway did not complete this payment. You can start a new secure checkout — you have not been charged twice.',
    },
    expired: {
      title: 'Payment session expired',
      body: 'UPI sessions last five minutes. Start a new session to get a fresh QR code and reference.',
    },
    cancelled: {
      title: 'Order cancelled',
      body: 'This order was cancelled, so it can no longer be paid. Contact support if you already sent money.',
    },
    unavailable: {
      title: 'FAM Gateway is unavailable',
      body: 'Online UPI payment is not configured right now. Contact support and we will complete your order another way.',
    },
  }[state]

  return (
    <div className="container max-w-4xl py-10 sm:py-14">
      <Link to={`/order/${order.orderNumber}`} className="inline-flex items-center gap-1.5 text-xs text-ink-muted hover:text-ink">
        <ArrowLeft className="h-3.5 w-3.5" /> Order details
      </Link>

      <div className="mt-4 grid gap-6 lg:grid-cols-[1.15fr_0.85fr]">
        {/* Payment panel — red on near-black, matching the storefront */}
        <section className="relative overflow-hidden rounded-2xl border border-brand/25 bg-[#0B0B0E] p-6 text-white shadow-[0_30px_80px_-40px_rgba(255,32,32,0.4)]">
          <div
            className="pointer-events-none absolute inset-0"
            style={{ background: 'radial-gradient(120% 70% at 0% 0%, rgba(255,32,32,0.22), transparent 60%)' }}
            aria-hidden
          />
          <div className="relative">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <span className="flex h-10 w-10 items-center justify-center rounded-xl bg-brand text-white">
                  <CreditCard className="h-5 w-5" aria-hidden />
                </span>
                <div>
                  <p className="font-display text-[15px] font-semibold">FAM Gateway</p>
                  <p className="text-[11px] uppercase tracking-[0.18em] text-white/45">UPI · INR</p>
                </div>
              </div>
              <div className="flex items-center gap-2">
                {gateway.environment === 'TEST' ? (
                  <Badge tone="warning" className="border-amber-400/30 bg-amber-400/10 text-amber-300">
                    Test mode
                  </Badge>
                ) : null}
                <Badge tone="outline" className="border-white/15 bg-white/[0.04] text-white/70">
                  Secure checkout
                </Badge>
              </div>
            </div>

            <div className="mt-6">
              <p className="text-[11px] uppercase tracking-[0.2em] text-white/40">Amount payable</p>
              <p className="mt-1 font-display text-[38px] font-semibold leading-none tracking-[-0.03em] tabular-nums text-white">
                {inrAmount !== null ? inr(inrAmount) : `${(order.totalCents / 100).toFixed(2)} ${order.currency}`}
              </p>
              <p className="mt-2 text-xs text-white/50">
                Order {order.orderNumber} · {money(order.totalCents)} · {' '}
                {order.paymentStatus === 'PAID' ? 'paid' : 'awaiting payment'}
              </p>
            </div>

            <div
              className={cn(
                'mt-6 flex items-start gap-2.5 rounded-xl border p-3.5 text-[13px] leading-relaxed',
                state === 'success' && 'border-emerald-400/30 bg-emerald-400/10 text-emerald-200',
                (state === 'failed' || state === 'cancelled') && 'border-brand/40 bg-brand/10 text-red-200',
                (state === 'pending' || state === 'verifying' || state === 'idle') && 'border-white/12 bg-white/[0.04] text-white/75',
                (state === 'expired' || state === 'unavailable') && 'border-amber-400/30 bg-amber-400/10 text-amber-200',
              )}
            >
              <StateIcon state={state} />
              <div>
                <p className="font-medium text-white">{copy.title}</p>
                <p className="mt-0.5 text-white/70">{copy.body}</p>
              </div>
            </div>

            {actionError ? (
              <p className="mt-3 rounded-lg border border-brand/40 bg-brand/10 px-3 py-2 text-xs text-red-200">{actionError}</p>
            ) : null}

            <div className="mt-5 flex flex-wrap gap-2.5">
              {(state === 'idle' || state === 'failed' || state === 'expired') && gateway.ready ? (
                <Button type="button" size="lg" className="seasonal-cta" onClick={() => void payNow()} disabled={busy !== null}>
                  {busy === 'session' ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
                  {state === 'idle' ? 'Pay now' : 'Start a new payment'}
                </Button>
              ) : null}

              {(state === 'pending' || state === 'verifying') ? (
                <>
                  <Button type="button" size="lg" variant="outline" onClick={() => void checkNow()} disabled={busy !== null}>
                    {busy === 'verify' ? <Loader2 className="h-4 w-4 animate-spin" /> : <RefreshCw className="h-4 w-4" />}
                    Check status
                  </Button>
                  {transaction?.gatewayOrderId ? (
                    <Button asChild size="lg" variant="ghost" className="text-white/70">
                      <a
                        href={`https://famgateway.in/pay.php?order_id=${encodeURIComponent(transaction.gatewayOrderId)}`}
                        target="_blank"
                        rel="noreferrer"
                      >
                        Reopen checkout
                      </a>
                    </Button>
                  ) : null}
                </>
              ) : null}

              {state === 'success' ? (
                <Button asChild size="lg" className="seasonal-cta">
                  <Link to={`/order/${order.orderNumber}`}>
                    <CheckCircle2 className="h-4 w-4" /> View order
                  </Link>
                </Button>
              ) : null}

              {(state === 'unavailable' || state === 'cancelled') ? (
                <Button asChild size="lg" variant="outline">
                  <Link to="/support">Contact support</Link>
                </Button>
              ) : null}
            </div>

            <p className="mt-5 flex items-start gap-1.5 text-[11px] leading-relaxed text-white/40">
              <ShieldCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              This page never marks a payment as complete. Only a server-verified gateway response (or a
              signature-checked webhook) can mark your order paid.
            </p>

            {transaction?.reference ? (
              <p className="mt-2 text-[11px] text-white/35">
                Gateway reference <span className="font-mono">{transaction.reference}</span>
              </p>
            ) : null}
          </div>
        </section>

        {/* Order summary */}
        <aside className="space-y-4">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display text-base font-semibold">Order summary</h2>
              <Badge tone="outline">{order.orderNumber}</Badge>
            </div>

            <ul className="mt-4 space-y-3">
              {order.items.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <div className="h-12 w-12 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-alt">
                    {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{item.name}</p>
                    <p className="text-xs text-ink-muted">
                      {item.variantLabel ? `${item.variantLabel} · ` : ''}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm tabular-nums">{money(item.totalCents)}</span>
                </li>
              ))}
              {order.items.length === 0 ? <li className="text-sm text-ink-muted">No items on this order.</li> : null}
            </ul>

            <Separator className="my-4" />

            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd className="tabular-nums">{money(order.subtotalCents)}</dd>
              </div>
              {order.discountCents > 0 ? (
                <div className="flex justify-between text-emerald-400">
                  <dt>Discount{order.couponCode ? ` (${order.couponCode})` : ''}</dt>
                  <dd className="tabular-nums">−{money(order.discountCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-line pt-2">
                <dt className="font-medium">Total</dt>
                <dd className="font-display text-base font-semibold tabular-nums">{money(order.totalCents)}</dd>
              </div>
              {inrAmount !== null ? (
                <div className="flex justify-between text-xs text-ink-faint">
                  <dt>UPI amount</dt>
                  <dd className="tabular-nums">{inr(inrAmount)}</dd>
                </div>
              ) : null}
            </dl>

            <p className="mt-4 text-xs leading-relaxed text-ink-faint">
              {order.email ? `A receipt and delivery details go to ${order.email}.` : 'Keep this page for your records.'}
            </p>
            {transaction?.expiresAt && (state === 'pending' || state === 'idle') ? (
              <p className="mt-2 flex items-center gap-1.5 text-xs text-ink-faint">
                <Clock className="h-3 w-3" /> Session valid until {formatDate(transaction.expiresAt, true)}
              </p>
            ) : null}
          </div>

          <div className="rounded-2xl border border-line bg-surface-alt/40 p-4 text-xs leading-relaxed text-ink-muted">
            <p className="flex items-center gap-1.5 font-medium text-ink">
              <BadgeCheck className="h-3.5 w-3.5 text-brand" /> Verified payment
            </p>
            <p className="mt-1">
              FAM Gateway settles UPI payments directly to the merchant. We verify the payment server-side before delivery,
              and duplicate gateway notifications are ignored.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}

function StateIcon({ state }: { state: string }) {
  const className = 'mt-0.5 h-4 w-4 shrink-0'
  if (state === 'success') return <CheckCircle2 className={className} aria-hidden />
  if (state === 'failed' || state === 'cancelled') return <XCircle className={className} aria-hidden />
  if (state === 'expired' || state === 'unavailable') return <AlertTriangle className={className} aria-hidden />
  if (state === 'pending' || state === 'verifying') return <Loader2 className={cn(className, 'animate-spin')} aria-hidden />
  return <Lock className={className} aria-hidden />
}
