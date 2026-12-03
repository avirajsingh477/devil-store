import { Link } from 'react-router-dom'
import { ArrowUpRight, ImageOff, Plus } from 'lucide-react'
import { useStore } from '@/providers/store'
import { useCart } from '@/providers/cart'
import { cn } from '@/lib/utils'
import { Badge } from '@/components/ui/data'
import { isSeasonalProduct, seasonalProductLabel } from '@/seasonal/config'
import { SnowflakeMark } from '@/seasonal/SnowflakeMark'
import { PriceTag, RatingStars } from './ProductBits'
import type { Product } from '@/lib/types'

export function ProductCard({ product, className }: { product: Product; className?: string }) {
  const { money } = useStore()
  const { add } = useCart()
  const image = product.images[0]
  const soldOut = !product.stock.inStock
  const seasonalPick = isSeasonalProduct(product.id)
  const seasonalBadge = seasonalPick && product.discountPercent ? seasonalProductLabel(product.id) : null

  return (
    <article className={cn('group relative flex flex-col', seasonalPick && 'seasonal-pick', className)}>
      <Link
        to={`/product/${product.slug}`}
        className="relative block overflow-hidden rounded-2xl border border-line bg-surface-alt transition-colors duration-300 group-hover:border-line-strong"
        aria-label={product.name}
      >
        <div className="aspect-square w-full">
          {image ? (
            <img
              src={image.url}
              alt={image.alt ?? product.name}
              loading="lazy"
              className="h-full w-full object-cover transition-transform duration-500 ease-out md:group-hover:scale-[1.02]"
            />
          ) : (
            <div className="flex h-full w-full items-center justify-center text-ink-faint">
              <ImageOff className="h-6 w-6" aria-hidden />
            </div>
          )}
        </div>

        <div className="absolute left-3 top-3 flex flex-col items-start gap-1.5">
          {product.discountPercent ? <Badge tone="brand">−{product.discountPercent}%</Badge> : null}
          {product.isFeatured && !product.discountPercent ? <Badge tone="neutral">Featured</Badge> : null}
          {soldOut ? <Badge tone="neutral">Sold out</Badge> : null}
        </div>

        <span className="pointer-events-none absolute right-3 top-3 flex h-8 w-8 items-center justify-center rounded-lg border border-line bg-surface/95 text-ink opacity-0 transition-opacity duration-300 group-hover:opacity-100">
          <ArrowUpRight className="h-4 w-4" aria-hidden />
        </span>

        {seasonalPick ? (
          <SnowflakeMark className="seasonal-flake pointer-events-none absolute bottom-3 left-3 h-3.5 w-3.5 text-white/60 drop-shadow-[0_1px_2px_rgba(0,0,0,0.6)]" />
        ) : null}
      </Link>

      <div className="flex flex-1 flex-col px-0.5 pt-3.5">
        <div className="flex flex-wrap items-center justify-between gap-x-2 gap-y-1">
          <p className="min-w-0 truncate text-xs font-medium tracking-[0.01em] text-ink-faint">{product.category.name}</p>
          {seasonalBadge ? (
            <span className="seasonal-badge shrink-0">
              <SnowflakeMark className="h-2 w-2" />
              {seasonalBadge}
            </span>
          ) : null}
        </div>
        <h3 className="mt-1 line-clamp-2 font-display text-[16px] font-semibold leading-[1.4] tracking-[-0.01em] text-ink">
          <Link to={`/product/${product.slug}`} className="transition-colors hover:text-ink-soft">
            {product.name}
          </Link>
        </h3>
        <div className="mt-1.5">
          <RatingStars average={product.rating.average} count={product.rating.count} />
        </div>
        <div className="mt-auto flex items-end justify-between gap-3 pt-3">
          <div className="min-w-0">
            <PriceTag cents={product.priceCents} compareAt={product.compareAtCents} format={money} />
          </div>
          <button
            type="button"
            onClick={() => void add(product.id, 1)}
            disabled={soldOut}
            className={cn(
              'flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border transition-colors duration-200',
              soldOut
                ? 'cursor-not-allowed border-line text-ink-faint'
                : 'border-line-strong text-ink hover:border-brand hover:bg-brand hover:text-white',
            )}
            aria-label={`Add ${product.name} to cart`}
          >
            <Plus className="h-4 w-4" />
          </button>
        </div>
      </div>
    </article>
  )
}
