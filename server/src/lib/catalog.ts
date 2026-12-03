import type { Prisma } from '@prisma/client'
import { discountPercent } from './money.js'

export const productInclude = {
  images: { orderBy: { position: 'asc' } },
  variants: { where: { isActive: true }, orderBy: { position: 'asc' } },
  category: true,
  _count: { select: { reviews: { where: { status: 'APPROVED' } } } },
} satisfies Prisma.ProductInclude

export type ProductWithRelations = Prisma.ProductGetPayload<{ include: typeof productInclude }>

export type StockInfo = {
  inStock: boolean
  level: 'in_stock' | 'low_stock' | 'out_of_stock'
  /** Not exposed publicly — used server-side for quantity limits. */
  available: number
}

export function stockOf(product: ProductWithRelations, variantStock?: number | null): StockInfo {
  let available: number
  if (typeof variantStock === 'number' && variantStock > 0) {
    available = variantStock
  } else if (product.usesInventory) {
    available = product.inventoryCount
  } else if (product.stockUnlimited) {
    available = 9999
  } else {
    available = product.stockQty
  }
  if (product.stockUnlimited) available = Math.max(available, 9999)
  const inStock = available > 0
  const level = !inStock ? 'out_of_stock' : available <= product.lowStockAt ? 'low_stock' : 'in_stock'
  return { inStock, level, available }
}

export const deliveryLabels: Record<string, string> = {
  INSTANT_KEY: 'Instant digital delivery',
  ACCOUNT_CREDENTIALS: 'Manual account activation',
  LICENSE_KEY: 'Instant license key',
  DOWNLOAD_LINK: 'Download link & activation key',
  MANUAL: 'Manual delivery by our team',
}

export function publicProduct(product: ProductWithRelations) {
  const stock = stockOf(product)
  return {
    id: product.id,
    slug: product.slug,
    name: product.name,
    sku: product.sku,
    shortDescription: product.shortDescription,
    priceCents: product.priceCents,
    compareAtCents: product.compareAtCents,
    discountPercent: discountPercent(product.priceCents, product.compareAtCents),
    currency: product.currency,
    productType: product.productType,
    deliveryType: product.deliveryType,
    deliveryLabel: deliveryLabels[product.deliveryType] ?? 'Digital delivery',
    stock: { inStock: stock.inStock, level: stock.level },
    stockUnlimited: product.stockUnlimited,
    isFeatured: product.isFeatured,
    rating: { average: Number(product.ratingAvg.toFixed(2)), count: product.ratingCount },
    salesCount: product.salesCount,
    category: { id: product.category.id, name: product.category.name, slug: product.category.slug },
    images: product.images.map((image) => ({ id: image.id, url: image.url, alt: image.alt })),
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      value: variant.value,
      priceCents: variant.priceCents ?? product.priceCents,
      inStock: variant.stockQty > 0,
    })),
    publishedAt: product.publishedAt,
    createdAt: product.createdAt,
  }
}

export function publicProductDetail(
  product: ProductWithRelations & { faqs: { id: string; question: string; answer: string }[] },
) {
  const base = publicProduct(product)
  return {
    ...base,
    description: product.description,
    features: product.features ?? [],
    specs: product.specs ?? [],
    faqs: product.faqs.map((faq) => ({ id: faq.id, question: faq.question, answer: faq.answer })),
    seo: { title: product.seoTitle ?? product.name, description: product.seoDescription ?? product.shortDescription },
  }
}

/** Admin view: includes management data but never decrypted inventory values. */
export function adminProduct(product: ProductWithRelations) {
  const stock = stockOf(product)
  return {
    ...publicProduct(product),
    description: product.description,
    features: product.features ?? [],
    specs: product.specs ?? [],
    status: product.status,
    lowStockAt: product.lowStockAt,
    stockQty: product.stockQty,
    availableStock: stock.available,
    inventoryAvailable: product.inventoryCount,
    usesInventory: product.usesInventory,
    reviewCount: product._count.reviews,
    seoTitle: product.seoTitle,
    seoDescription: product.seoDescription,
    categoryId: product.categoryId,
    variants: product.variants.map((variant) => ({
      id: variant.id,
      name: variant.name,
      value: variant.value,
      priceCents: variant.priceCents,
      stockQty: variant.stockQty,
      sku: variant.sku,
      isActive: variant.isActive,
    })),
    updatedAt: product.updatedAt,
  }
}

export function orderStatusLabel(status: string): string {
  return status
    .toLowerCase()
    .split('_')
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(' ')
}
