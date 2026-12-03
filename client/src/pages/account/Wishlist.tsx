import { Link } from 'react-router-dom'
import { Heart, ShoppingBag, Trash2 } from 'lucide-react'
import { toast } from 'sonner'
import { api, errorMessage } from '@/lib/api'
import { useAsync } from '@/hooks/useAsync'
import { useCart } from '@/providers/cart'
import { useStore } from '@/providers/store'
import { Button } from '@/components/ui/button'
import { EmptyState, Skeleton } from '@/components/ui/data'
import { PriceTag, StockPill } from '@/components/product/ProductBits'
import type { Product } from '@/lib/types'

type WishlistItem = { id: string; createdAt: string; product: Product }

export function AccountWishlistPage() {
  const { money } = useStore()
  const { add } = useCart()
  const { data, loading, reload } = useAsync(() => api.get<{ items: WishlistItem[] }>('/wishlist'), [])

  const remove = async (productId: string) => {
    try {
      await api.del(`/wishlist/${productId}`)
      toast.success('Removed from wishlist')
      reload()
    } catch (error) {
      toast.error(errorMessage(error))
    }
  }

  return (
    <div>
      <header>
        <p className="eyebrow">Saved</p>
        <h1 className="mt-2 font-display text-2xl font-semibold tracking-tight">Wishlist</h1>
        <p className="mt-1.5 text-sm text-ink-muted">Products you’re keeping an eye on.</p>
      </header>

      <div className="mt-6">
        {loading ? (
          <div className="grid gap-3 sm:grid-cols-2">
            {Array.from({ length: 4 }).map((_, index) => (
              <Skeleton key={index} className="h-24 w-full rounded-2xl" />
            ))}
          </div>
        ) : data && data.items.length > 0 ? (
          <ul className="grid gap-3 sm:grid-cols-2">
            {data.items.map((item) => (
              <li key={item.id} className="flex gap-3 rounded-2xl border border-line bg-surface p-3.5">
                <Link to={`/product/${item.product.slug}`} className="h-20 w-20 shrink-0 overflow-hidden rounded-xl border border-line bg-surface-alt">
                  {item.product.images[0] ? <img src={item.product.images[0].url} alt="" className="h-full w-full object-cover" /> : null}
                </Link>
                <div className="min-w-0 flex-1">
                  <Link to={`/product/${item.product.slug}`} className="line-clamp-2 text-sm font-medium leading-snug hover:underline">
                    {item.product.name}
                  </Link>
                  <div className="mt-1.5 flex flex-wrap items-center gap-2">
                    <PriceTag cents={item.product.priceCents} compareAt={item.product.compareAtCents} format={money} size="sm" />
                    <StockPill level={item.product.stock.level} />
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <Button
                      size="sm"
                      variant="subtle"
                      onClick={() => void add(item.product.id, 1)}
                      disabled={!item.product.stock.inStock}
                    >
                      <ShoppingBag className="h-3.5 w-3.5" /> Add to cart
                    </Button>
                    <Button size="icon-sm" variant="ghost" onClick={() => void remove(item.product.id)} aria-label="Remove from wishlist">
                      <Trash2 className="h-3.5 w-3.5" />
                    </Button>
                  </div>
                </div>
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState
            icon={<Heart className="h-5 w-5" />}
            title="Your wishlist is empty"
            description="Tap the heart on a product page to save it here."
            action={
              <Button asChild>
                <Link to="/shop">Browse products</Link>
              </Button>
            }
          />
        )}
      </div>
    </div>
  )
}
