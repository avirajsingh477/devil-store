/**
 * Auto-delivery system for license keys.
 * When payment is confirmed, automatically reserve and deliver available keys.
 */

import { prisma } from '../db.js'
import { decryptSecret } from './crypto.js'
import { syncInventoryCounts } from './inventory.js'

export interface AutoDeliveryResult {
  deliveredCount: number
  remainingManual: number
  fullyDelivered: boolean
}

/**
 * Attempt auto-delivery for all unfulfilled items in a paid order.
 * For products that use inventory, atomically reserve an available key.
 * For products that don't use inventory, skip (manual fulfillment still needed).
 * 
 * Returns delivery result summary.
 */
export async function autoDeliverOrderItems(
  orderId: string,
  actorId: string | null = null,
): Promise<AutoDeliveryResult> {
  const order = await prisma.order.findUnique({
    where: { id: orderId },
    include: {
      items: {
        include: {
          product: true,
          fulfilment: true,
        },
      },
    },
  })

  if (!order) {
    return { deliveredCount: 0, remainingManual: 0, fullyDelivered: false }
  }

  if (order.paymentStatus !== 'PAID') {
    return { deliveredCount: 0, remainingManual: 0, fullyDelivered: false }
  }

  let deliveredCount = 0
  let remainingManual = 0

  for (const item of order.items) {
    // Skip already fulfilled items
    if (item.fulfilment) {
      deliveredCount++
      continue
    }

    const product = item.product

    // Only auto-deliver for inventory-tracked products
    if (!product || !product.usesInventory) {
      remainingManual++
      continue
    }

    // Atomically reserve a single available inventory item. Reserving by product
    // alone would lock every remaining key for the same product, so claim one
    // candidate by id with an `AVAILABLE` guard and retry if another order wins.
    let reserved = { count: 0 }
    for (let attempt = 0; attempt < 3; attempt += 1) {
      const candidate = await prisma.inventoryItem.findFirst({
        where: { productId: product.id, status: 'AVAILABLE' },
        orderBy: { createdAt: 'asc' },
        select: { id: true },
      })
      if (!candidate) break
      reserved = await prisma.inventoryItem.updateMany({
        where: { id: candidate.id, productId: product.id, status: 'AVAILABLE' },
        data: {
          status: 'RESERVED',
          reservedAt: new Date(),
          orderItemId: item.id,
        },
      })
      if (reserved.count === 1) break
    }

    if (reserved.count === 0) {
      // No available keys - cannot auto-deliver
      remainingManual++
      continue
    }

    // Get the reserved inventory item
    const inventoryItem = await prisma.inventoryItem.findFirst({
      where: {
        productId: product.id,
        status: 'RESERVED',
        orderItemId: item.id,
      },
      orderBy: { reservedAt: 'desc' },
    })

    if (!inventoryItem) {
      remainingManual++
      continue
    }

    // Fulfilment.fulfilledById is a required FK. Automated deliveries often have
    // no acting user (guest checkout, webhook settlement), so attribute the
    // delivery to the store owner instead of writing an empty id, which fails
    // the FK and silently blocks delivery.
    const fulfilledById =
      actorId ??
      order.userId ??
      (
        await prisma.user.findFirst({
          where: { role: { in: ['MAIN_OWNER', 'SECOND_OWNER'] } },
          orderBy: { createdAt: 'asc' },
          select: { id: true },
        })
      )?.id

    if (!fulfilledById) {
      remainingManual++
      continue
    }

    // Create fulfillment with the encrypted key
    try {
      await prisma.$transaction(async (tx) => {
        // Claim the inventory item as SOLD
        const claim = await tx.inventoryItem.updateMany({
          where: {
            id: inventoryItem.id,
            productId: product.id,
            status: 'RESERVED',
          },
          data: {
            status: 'SOLD',
            soldAt: new Date(),
          },
        })

        if (claim.count !== 1) {
          throw new Error('Inventory item was claimed by another process')
        }

        // Create fulfillment record
        await tx.fulfilment.create({
          data: {
            orderItemId: item.id,
            method: 'AUTO_KEY',
            deliveryStatus: 'DELIVERED',
            payloadEncrypted: inventoryItem.encryptedValue,
            instructions: `License key for ${item.nameSnapshot}`,
            fulfilledById
          },
        })

        // Sync inventory counts
        await syncInventoryCounts(tx, product.id)
      })

      deliveredCount++
      // salesCount is incremented by the caller that marks the order paid;
      // incrementing here too would count every sale twice.
    } catch (error) {
      console.error(`[auto-delivery] Failed to deliver key for item ${item.id}:`, error)
      // Revert the reserved item back to AVAILABLE if fulfillment failed
      await prisma.inventoryItem.updateMany({
        where: {
          id: inventoryItem.id,
          status: 'RESERVED',
          orderItemId: item.id,
        },
        data: {
          status: 'AVAILABLE',
          reservedAt: null,
          orderItemId: null,
        },
      }).catch(() => undefined)
      remainingManual++
    }
  }

  const remainingUnhandled = await prisma.orderItem.count({
    where: { orderId: order.id, fulfilment: null },
  })

  const fullyDelivered = remainingUnhandled === 0

  // Update order status
  if (fullyDelivered && order.status !== 'FULFILLED' && order.status !== 'COMPLETED') {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'FULFILLED',
        fulfilledAt: new Date(),
      },
    })
  } else if (!fullyDelivered && order.status !== 'AWAITING_MANUAL_FULFILMENT' && order.status !== 'FULFILLED' && order.status !== 'COMPLETED') {
    await prisma.order.update({
      where: { id: order.id },
      data: {
        status: 'AWAITING_MANUAL_FULFILMENT',
      },
    })
  }

  return { deliveredCount, remainingManual, fullyDelivered }
}