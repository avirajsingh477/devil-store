import { useState } from 'react'
import { Link } from 'react-router-dom'
import { ArrowRight, ShoppingBag, Tag, Trash2 } from 'lucide-react'
import { useCart } from '@/providers/cart'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { Badge, EmptyState, Separator } from '@/components/ui/data'
import { Input } from '@/components/ui/form'
import { QuantityStepper, StockPill } from '@/components/product/ProductBits'

export function CartPage() {
  const { cart, loading, updateItem, removeItem, applyCoupon, removeCoupon } = useCart()
  const { money, settings } = useStore()
  const [code, setCode] = useState('')
  const [applying, setApplying] = useState(false)

  const items = cart?.items ?? []

  if (loading && !cart) {
    return <div className="container py-20 text-sm text-ink-muted">Loading your cart…</div>
  }

  if (items.length === 0) {
    return (
      <div className="container py-16 sm:py-24">
        <EmptyState
          icon={<ShoppingBag className="h-5 w-5" />}
          title="Your cart is empty"
          description="Browse the catalogue and add something worth upgrading for."
          action={
            <Button asChild>
              <Link to="/shop">
                Browse products <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
          }
        />
      </div>
    )
  }

  return (
    <div className="container py-10 sm:py-14">
      <header className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="eyebrow">Cart</p>
          <h1 className="mt-2 font-display text-[32px] font-semibold tracking-[-0.03em]">Your selection</h1>
          <p className="mt-1.5 text-sm text-ink-muted">
            {cart?.itemCount} item{cart?.itemCount === 1 ? '' : 's'} · prices in {settings.currency}
          </p>
        </div>
        <Button asChild variant="ghost" size="sm">
          <Link to="/shop">Continue shopping</Link>
        </Button>
      </header>

      <div className="mt-8 grid gap-8 lg:grid-cols-[1.5fr_0.9fr] lg:items-start">
        <div className="rounded-2xl border border-line bg-surface">
          <ul className="divide-y divide-line">
            {items.map((item) => (
              <li key={item.id} className="flex gap-4 p-4 sm:p-5">
                <Link to={`/product/${item.slug}`} className="h-24 w-24 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-alt">
                  {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
                </Link>
                <div className="min-w-0 flex-1">
                  <div className="flex flex-wrap items-start justify-between gap-2">
                    <div className="min-w-0">
                      <Link to={`/product/${item.slug}`} className="font-display text-[15px] font-medium text-ink hover:underline">
                        {item.name}
                      </Link>
                      {item.variantLabel ? <p className="mt-0.5 text-xs text-ink-muted">{item.variantLabel}</p> : null}
                      <div className="mt-1.5 flex flex-wrap items-center gap-2">
                        <StockPill level={item.stockLevel} />
                        {item.compareAtCents && item.compareAtCents > item.unitPriceCents ? (
                          <span className="text-xs text-ink-faint line-through">{money(item.compareAtCents)}</span>
                        ) : null}
                      </div>
                    </div>
                    <p className="font-display text-[15px] font-semibold">{money(item.totalCents)}</p>
                  </div>
                  {item.issue ? <p className="mt-1.5 text-xs text-brand">{item.issue}</p> : null}
                  <div className="mt-3 flex items-center justify-between gap-3">
                    <QuantityStepper
                      value={item.quantity}
                      onChange={(quantity) => void updateItem(item.id, quantity)}
                      max={Math.max(1, item.maxQuantity)}
                      size="sm"
                      disabled={!item.inStock}
                    />
                    <button
                      type="button"
                      onClick={() => void removeItem(item.id)}
                      className="inline-flex items-center gap-1.5 text-xs text-ink-muted transition-colors hover:text-brand"
                    >
                      <Trash2 className="h-3.5 w-3.5" /> Remove
                    </button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        </div>

        <aside className="space-y-4 lg:sticky lg:top-24">
          <div className="rounded-2xl border border-line bg-surface p-5">
            <h2 className="font-display text-base font-semibold">Order summary</h2>

            <div className="mt-4 space-y-2.5 text-sm">
              <div className="flex items-center justify-between">
                <span className="text-ink-muted">Subtotal</span>
                <span>{money(cart?.subtotalCents ?? 0)}</span>
              </div>
              {cart?.discountCents ? (
                <div className="flex items-center justify-between text-emerald-400">
                  <span>Discount</span>
                  <span>−{money(cart.discountCents)}</span>
                </div>
              ) : null}
              <Separator className="my-1" />
              <div className="flex items-center justify-between">
                <span className="font-medium text-ink">Total</span>
                <span className="font-display text-lg font-semibold">{money(cart?.totalCents ?? 0)}</span>
              </div>
            </div>

            {cart?.coupon ? (
              <div className="mt-4 flex items-center justify-between gap-2 rounded-xl border border-emerald-500/25 bg-emerald-500/10 px-3 py-2.5 text-xs text-emerald-400">
                <span className="inline-flex items-center gap-1.5">
                  <Tag className="h-3.5 w-3.5" /> {cart.coupon.code} applied
                </span>
                <button type="button" onClick={() => void removeCoupon()} className="underline underline-offset-2 hover:no-underline">
                  Remove
                </button>
              </div>
            ) : (
              <form
                className="mt-4 flex gap-2"
                onSubmit={async (event) => {
                  event.preventDefault()
                  if (!code.trim()) return
                  setApplying(true)
                  const ok = await applyCoupon(code.trim())
                  if (ok) setCode('')
                  setApplying(false)
                }}
              >
                <Input
                  value={code}
                  onChange={(event) => setCode(event.target.value.toUpperCase())}
                  placeholder="Coupon code"
                  aria-label="Coupon code"
                  className="h-10"
                />
                <Button type="submit" variant="outline" className="h-10" disabled={applying}>
                  Apply
                </Button>
              </form>
            )}

            <Button asChild size="lg" className="mt-5 w-full">
              <Link to="/checkout">
                Proceed to checkout <ArrowRight className="h-4 w-4" />
              </Link>
            </Button>
            <p className="mt-3 text-center text-xs leading-relaxed text-ink-faint">
              {settings.guestCheckout ? 'Guest checkout available. ' : ''}Payment is confirmed manually before delivery.
            </p>
          </div>

          {cart?.hasIssues ? (
            <div className="rounded-2xl border border-brand/20 bg-brand-soft p-4 text-xs text-brand">
              Some items need attention before checkout. Adjust quantities or remove unavailable products.
            </div>
          ) : null}

          <div className="rounded-2xl border border-line bg-surface-alt/60 p-4">
            <Badge tone="outline">Need help?</Badge>
            <p className="mt-2 text-xs leading-relaxed text-ink-muted">
              Questions about an order or a product? <Link to="/support" className="underline underline-offset-2 hover:text-ink">Contact support</Link> and we’ll reply by email and in your account.
            </p>
          </div>
        </aside>
      </div>
    </div>
  )
}
