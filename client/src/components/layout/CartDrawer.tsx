import { Link } from 'react-router-dom'
import { ShoppingBag, Trash2 } from 'lucide-react'
import { useCart } from '@/providers/cart'
import { useStore } from '@/providers/store'
import { Sheet } from '@/components/ui/dialog'
import { Button } from '@/components/ui/button'
import { EmptyState } from '@/components/ui/data'
import { QuantityStepper } from '@/components/product/ProductBits'

export function CartDrawer() {
  const { cart, open, setOpen, updateItem, removeItem } = useCart()
  const { money } = useStore()
  const items = cart?.items ?? []

  return (
    <Sheet
      open={open}
      onOpenChange={setOpen}
      title="Your cart"
      description={items.length > 0 ? `${cart?.itemCount} item${cart?.itemCount === 1 ? '' : 's'}` : undefined}
      footer={
        items.length > 0 ? (
          <div className="space-y-3">
            <div className="flex items-center justify-between text-sm">
              <span className="text-ink-muted">Subtotal</span>
              <span className="font-display text-base font-semibold text-ink">{money(cart?.subtotalCents ?? 0)}</span>
            </div>
            {cart?.discountCents ? (
              <div className="flex items-center justify-between text-sm text-emerald-400">
                <span>Discount</span>
                <span>−{money(cart.discountCents)}</span>
              </div>
            ) : null}
            <p className="text-xs text-ink-faint">Delivery details are confirmed at checkout.</p>
            <Button asChild className="w-full">
              <Link to="/checkout" onClick={() => setOpen(false)}>
                Checkout · {money(cart?.totalCents ?? 0)}
              </Link>
            </Button>
            <Button asChild variant="outline" className="w-full">
              <Link to="/cart" onClick={() => setOpen(false)}>
                View full cart
              </Link>
            </Button>
          </div>
        ) : null
      }
    >
      {items.length === 0 ? (
        <div className="p-5">
          <EmptyState
            icon={<ShoppingBag className="h-5 w-5" />}
            title="Your cart is empty"
            description="Browse the catalogue and add something worth upgrading for."
            action={
              <Button asChild size="sm">
                <Link to="/shop" onClick={() => setOpen(false)}>
                  Start shopping
                </Link>
              </Button>
            }
          />
        </div>
      ) : (
        <ul className="divide-y divide-line">
          {items.map((item) => (
            <li key={item.id} className="flex gap-3.5 p-4">
              <Link to={`/product/${item.slug}`} onClick={() => setOpen(false)} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-alt">
                {item.image ? <img src={item.image} alt="" className="h-full w-full object-cover" /> : null}
              </Link>
              <div className="min-w-0 flex-1">
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <Link to={`/product/${item.slug}`} onClick={() => setOpen(false)} className="block truncate text-sm font-medium text-ink hover:underline">
                      {item.name}
                    </Link>
                    {item.variantLabel ? <p className="mt-0.5 text-xs text-ink-muted">{item.variantLabel}</p> : null}
                  </div>
                  <button
                    type="button"
                    onClick={() => void removeItem(item.id)}
                    className="rounded-md p-1 text-ink-faint transition-colors hover:bg-brand-soft hover:text-brand"
                    aria-label={`Remove ${item.name}`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </div>
                {item.issue ? <p className="mt-1 text-xs text-brand">{item.issue}</p> : null}
                <div className="mt-2.5 flex items-center justify-between">
                  <QuantityStepper
                    value={item.quantity}
                    onChange={(quantity) => void updateItem(item.id, quantity)}
                    max={Math.max(1, item.maxQuantity)}
                    size="sm"
                    disabled={!item.inStock}
                  />
                  <span className="text-sm font-medium text-ink">{money(item.totalCents)}</span>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}
    </Sheet>
  )
}
