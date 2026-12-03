/**
 * Empties the catalogue and all data that points at it: products, categories,
 * stock items, images, wishlists, carts and the demo orders/reviews.
 * User accounts, store settings, coupons, FAQs and tickets are kept.
 *
 * Run with the API stopped, since the local PGlite server serves one connection.
 */
import { config } from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { PrismaClient } from '@prisma/client'

const here = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(here, '..')
config({ path: path.resolve(serverRoot, '.env') })
config({ path: path.resolve(serverRoot, '..', '.env') })

const prisma = new PrismaClient()

const steps: [string, () => Promise<{ count: number }>][] = [
  ['fulfilments', () => prisma.fulfilment.deleteMany()],
  ['payments', () => prisma.payment.deleteMany()],
  ['inventory items', () => prisma.inventoryItem.deleteMany()],
  ['order items', () => prisma.orderItem.deleteMany()],
  ['orders', () => prisma.order.deleteMany()],
  ['reviews', () => prisma.review.deleteMany()],
  ['wishlist items', () => prisma.wishlistItem.deleteMany()],
  ['cart items', () => prisma.cartItem.deleteMany()],
  ['carts', () => prisma.cart.deleteMany()],
  ['variants', () => prisma.productVariant.deleteMany()],
  ['images', () => prisma.productImage.deleteMany()],
  ['product FAQs', () => prisma.fAQ.deleteMany({ where: { productId: { not: null } } })],
  ['products', () => prisma.product.deleteMany()],
  ['categories', () => prisma.category.deleteMany()],
]

let total = 0
try {
  for (const [label, run] of steps) {
    const result = await run()
    total += result.count
    console.log(`[clear] ${label}: ${result.count}`)
  }
  console.log(`[clear] done — ${total} rows removed. The catalogue is empty.`)
} catch (error) {
  console.error('[clear] failed:', error)
  process.exitCode = 1
} finally {
  await prisma.$disconnect()
}
