import { useEffect, useState } from 'react'
import { Link, useNavigate } from 'react-router-dom'
import { useForm } from 'react-hook-form'
import { zodResolver } from '@hookform/resolvers/zod'
import { z } from 'zod'
import { CheckCircle2, CreditCard, Loader2, Lock } from 'lucide-react'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useAuth } from '@/providers/auth'
import { useCart } from '@/providers/cart'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'

import { EmptyState, Separator } from '@/components/ui/data'
import { Checkbox, Field, FormError, Input, Textarea } from '@/components/ui/form'
import { cn } from '@/lib/utils'
import type { Order } from '@/lib/types'

type PaymentMethod = {
  id: string
  label: string
  description: string
  instructions: string
  kind: string
}

const checkoutFormSchema = z.object({
  name: z.string().trim().min(2, 'Enter your full name').max(80),
  email: z.string().trim().toLowerCase().email('Enter a valid email').max(190),
  phone: z.string().trim().max(30).optional(),
  company: z.string().trim().max(120).optional(),
  country: z.string().trim().max(80).optional(),
  note: z.string().trim().max(1000).optional(),
  acceptedTerms: z.literal(true, { errorMap: () => ({ message: 'Please accept the terms to continue' }) }),
})
type CheckoutForm = z.infer<typeof checkoutFormSchema>

export function CheckoutPage() {
  const { cart, loading: cartLoading, refresh } = useCart()
  const { user } = useAuth()
  const { money, settings } = useStore()
  const navigate = useNavigate()
  const [serverError, setServerError] = useState('')
  const methods = useAsync(() => api.get<{ providers: PaymentMethod[] }>('/orders/payment-methods'), [])
  const [provider, setProvider] = useState('manual')
  useEffect(() => {
    const first = methods.data?.providers[0]
    if (first) setProvider(first.id)
  }, [methods.data])

  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<CheckoutForm>({
    resolver: zodResolver(checkoutFormSchema),
    defaultValues: {
      name: user?.name ?? '',
      email: user?.email ?? '',
      phone: '',
      company: '',
      country: '',
      note: '',
      acceptedTerms: false as unknown as true,
    },
  })

  const items = cart?.items ?? []

  const submit = handleSubmit(async (values) => {
    setServerError('')
    try {
      const data = await api.post<{ order: Order }>('/orders', {
        ...values,
        acceptedTerms: true,
        paymentProvider: provider
      })
      await refresh()
      // Redirect providers hand the customer to their own hosted checkout page.
      const next = data.order.paymentProvider === 'fam' ? `/pay/${data.order.orderNumber}` : `/order/${data.order.orderNumber}`
      navigate(next, { replace: true })
    } catch (error) {
      setServerError(errorMessage(error))
    }
  })

  if (!cartLoading && items.length === 0) {
    return (
      <div className="container py-20">
        <EmptyState
          title="Your cart is empty"
          description="Add a product before checking out."
          action={
            <Button asChild>
              <Link to="/shop">Browse products</Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="container py-10 sm:py-14">
      <header className="max-w-2xl">
        <p className="eyebrow">Checkout</p>
        <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em]">Complete your order</h1>
        <p className="mt-1.5 text-sm text-ink-muted">
          {user ? 'Signed in — this order will appear in your account.' : 'Checking out as a guest. You can create an account later with the same email.'}
        </p>
      </header>

      <form onSubmit={submit} className="mt-8 grid gap-8 lg:grid-cols-[1.4fr_0.9fr] lg:items-start" noValidate>
        <div className="space-y-6">
          {serverError ? <FormError>{serverError}</FormError> : null}

          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-base font-semibold">Contact details</h2>
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              <Field label="Full name" htmlFor="checkout-name" error={errors.name?.message} required>
                <Input id="checkout-name" autoComplete="name" invalid={Boolean(errors.name)} {...register('name')} />
              </Field>
              <Field label="Email" htmlFor="checkout-email" error={errors.email?.message} hint="Delivery details go here." required>
                <Input id="checkout-email" type="email" autoComplete="email" invalid={Boolean(errors.email)} {...register('email')} />
              </Field>
              <Field label="Phone" htmlFor="checkout-phone" hint="Optional, for delivery questions.">
                <Input id="checkout-phone" autoComplete="tel" {...register('phone')} />
              </Field>
              <Field label="Country" htmlFor="checkout-country">
                <Input id="checkout-country" autoComplete="country-name" {...register('country')} />
              </Field>
              <Field label="Company" htmlFor="checkout-company" className="sm:col-span-2" hint="Optional, for business purchases.">
                <Input id="checkout-company" autoComplete="organization" {...register('company')} />
              </Field>
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-base font-semibold">Payment</h2>
            <p className="mt-1 text-sm text-ink-muted">
              {provider === 'manual'
                ? 'We confirm payments manually before releasing delivery details. No card details are collected on this site.'
                : 'You will continue to FAM Gateway’s hosted UPI checkout after placing the order. Delivery starts only after the gateway confirms your payment.'}
            </p>
            <div className="mt-4 space-y-2.5">
              {(methods.data?.providers ?? []).map((method) => (
                <label
                  key={method.id}
                  className={cn(
                    'flex cursor-pointer items-start gap-3 rounded-xl border p-3.5 transition-colors',
                    provider === method.id ? 'border-brand bg-surface-alt/60' : 'border-line hover:border-line-strong',
                  )}
                >
                  <input
                    type="radio"
                    name="paymentProvider"
                    value={method.id}
                    checked={provider === method.id}
                    onChange={() => setProvider(method.id)}
                    className="mt-1 h-4 w-4 accent-ink"
                  />
                  <span className="min-w-0 flex-1">
                    <span className="flex flex-wrap items-center gap-2 text-sm font-medium text-ink">
                      <CreditCard className="h-4 w-4 text-ink-muted" />
                      {method.label}
                    </span>
                    <span className="mt-0.5 block text-xs leading-relaxed text-ink-muted">{method.description}</span>
                    {method.instructions ? (
                      <span className="mt-1.5 block text-xs leading-relaxed text-ink-faint">{method.instructions}</span>
                    ) : null}

                    
                  </span>
                </label>
              ))}
              {methods.data?.providers.length === 0 ? (
                <p className="rounded-xl border border-brand/20 bg-brand-soft p-3.5 text-sm text-brand">
                  No payment method is currently enabled. Please contact support.
                </p>
              ) : null}
            </div>
          </section>

          <section className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-base font-semibold">Order notes</h2>
            <div className="mt-4">
              <Field label="Anything we should know?" htmlFor="checkout-note" hint="Optional — delivery preferences or account details.">
                <Textarea id="checkout-note" rows={3} {...register('note')} />
              </Field>
            </div>
          </section>

          <div className="rounded-2xl border border-line bg-surface p-5">
            <Checkbox
              label={
                <span>
                  I agree to the{' '}
                  <Link to="/policies/terms" className="underline underline-offset-4 hover:text-ink">
                    terms of service
                  </Link>{' '}
                  and{' '}
                  <Link to="/policies/refunds" className="underline underline-offset-4 hover:text-ink">
                    refund policy
                  </Link>
                  .
                </span>
              }
              {...register('acceptedTerms')}
            />
            {errors.acceptedTerms?.message ? <p className="mt-2 text-xs text-destructive">{errors.acceptedTerms.message}</p> : null}
          </div>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-base font-semibold">Your order</h2>
            <ul className="mt-4 space-y-3">
              {items.map((item) => (
                <li key={item.id} className="flex gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden rounded-lg border border-line bg-surface-alt">
                    {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                  </div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-ink">{item.name}</p>
                    <p className="text-xs text-ink-muted">
                      {item.variantLabel ? `${item.variantLabel} · ` : ''}Qty {item.quantity}
                    </p>
                  </div>
                  <span className="text-sm">{money(item.totalCents)}</span>
                </li>
              ))}
            </ul>
            <Separator className="my-4" />
            <dl className="space-y-2 text-sm">
              <div className="flex justify-between">
                <dt className="text-ink-muted">Subtotal</dt>
                <dd>{money(cart?.subtotalCents ?? 0)}</dd>
              </div>
              {cart?.discountCents ? (
                <div className="flex justify-between text-emerald-400">
                  <dt>Discount {cart.coupon ? `(${cart.coupon.code})` : ''}</dt>
                  <dd>−{money(cart.discountCents)}</dd>
                </div>
              ) : null}
              <div className="flex justify-between border-t border-line pt-2">
                <dt className="font-medium text-ink">Total</dt>
                <dd className="font-display text-lg font-semibold">{money(cart?.totalCents ?? 0)}</dd>
              </div>
            </dl>

            <Button type="submit" size="lg" className="mt-5 w-full" disabled={isSubmitting || (methods.data?.providers.length ?? 0) === 0}>
              {isSubmitting ? <Loader2 className="h-4 w-4 animate-spin" /> : <Lock className="h-4 w-4" />}
              Place order
            </Button>
            <p className="mt-3 flex items-start gap-1.5 text-xs leading-relaxed text-ink-faint">
              <CheckCircle2 className="mt-0.5 h-3.5 w-3.5 shrink-0" />
              Orders are held as “pending payment” until our team confirms the transfer.
            </p>
            <p className="mt-2 text-xs text-ink-faint">
              Need to change something? <Link to="/cart" className="underline underline-offset-2 hover:text-ink">Back to cart</Link>
            </p>
          </div>

          {settings.maintenanceMode ? (
            <div className="rounded-2xl border border-brand/20 bg-brand-soft p-4 text-xs text-brand">
              The store is currently in maintenance mode; new orders may be rejected.
            </div>
          ) : null}
        </aside>
      </form>
    </div>
  )
}
