import type { SpiralItem } from '@/components/ui/InfiniteSpiral'
import type { Product } from '@/lib/types'

/** Turns catalogue products into spiral gallery cards, de-duplicated by slug. */
export function buildSpiralItems(products: Product[], limit = 14): SpiralItem[] {
  const items: SpiralItem[] = []
  const seen = new Set<string>()

  for (const product of products) {
    if (items.length >= limit) break
    const image = product.images[0]
    if (!image || seen.has(product.slug)) continue
    seen.add(product.slug)
    items.push({
      id: product.id,
      src: image.url,
      alt: image.alt ?? product.name,
      href: `/product/${product.slug}`,
      label: product.name,
    })
  }

  return items
}
