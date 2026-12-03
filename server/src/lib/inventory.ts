import type { Prisma, PrismaClient } from '@prisma/client'
import { prisma } from '../db.js'

type InventoryClient = PrismaClient | Prisma.TransactionClient

/**
 * Inventory availability is denormalised onto Product because Prisma cannot
 * filter relation counts inside a nested `_count` selection. Every write that
 * changes an inventory item's status must call this so storefront stock,
 * catalogue filters and the admin dashboard stay accurate.
 */
export async function syncInventoryCounts(client: InventoryClient, ...productIds: string[]) {
  const unique = [...new Set(productIds.filter(Boolean))]
  for (const productId of unique) {
    // Sequential on purpose: PGlite's socket server serialises one connection,
    // so parallel queries on the same client can drop it.
    const available = await client.inventoryItem.count({ where: { productId, status: 'AVAILABLE' } })
    const total = await client.inventoryItem.count({ where: { productId } })
    await client.product.update({
      where: { id: productId },
      data: { inventoryCount: available, usesInventory: total > 0 },
    })
  }
}

/** Rebuilds counters for every product; used by the seed and repair tooling. */
export async function syncAllInventoryCounts() {
  const products = await prisma.product.findMany({ select: { id: true } })
  for (const product of products) {
    await syncInventoryCounts(prisma, product.id)
  }
}
