import type { Prisma } from '@prisma/client'
import { decryptSecret } from './crypto.js'

export const orderInclude = {
  items: {
    include: {
      fulfilment: true,
      product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
    },
    orderBy: { id: 'asc' },
  },
  payments: { orderBy: { createdAt: 'desc' } },
} satisfies Prisma.OrderInclude

export type OrderWithItems = Prisma.OrderGetPayload<{ include: typeof orderInclude }>

export type OrderViewer = { userId?: string | null; isAdmin?: boolean; guestToken?: string | null }

export function canViewOrder(order: { userId: string | null; guestToken: string | null }, viewer: OrderViewer): boolean {
  if (viewer.isAdmin) return true
  if (order.userId && viewer.userId && order.userId === viewer.userId) return true
  if (order.guestToken && viewer.guestToken && order.guestToken === viewer.guestToken) return true
  return false
}

/**
 * Delivery payloads are decrypted only for the purchasing customer or an
 * administrator — never in list endpoints, never to other users.
 */
export function serializeOrder(order: OrderWithItems, options: { includeDelivery: boolean }) {
  return {
    id: order.id,
    orderNumber: order.orderNumber,
    status: order.status,
    paymentStatus: order.paymentStatus,
    email: order.email,
    customerName: order.customerName,
    phone: order.phone,
    company: order.company,
    country: order.country,
    subtotalCents: order.subtotalCents,
    discountCents: order.discountCents,
    totalCents: order.totalCents,
    currency: order.currency,
    couponCode: order.couponCode,
    paymentProvider: order.paymentProvider,
    paymentReference: order.paymentReference,
    customerNote: order.customerNote,
    isGuest: order.isGuest,
    isDemo: order.isDemo,
    createdAt: order.createdAt,
    paidAt: order.paidAt,
    fulfilledAt: order.fulfilledAt,
    completedAt: order.completedAt,
    items: order.items.map((item) => {
      const delivery =
        options.includeDelivery && item.fulfilment
          ? {
              payload: item.fulfilment.payloadEncrypted ? decryptSecret(item.fulfilment.payloadEncrypted) : null,
              instructions: item.fulfilment.instructions,
              fileName: item.fulfilment.fileName,
              fileId: item.fulfilment.filePath ? item.fulfilment.id : null,
              deliveredAt: item.fulfilment.createdAt,
            }
          : null
      return {
        id: item.id,
        productId: item.productId,
        productSlug: item.slugSnapshot,
        name: item.nameSnapshot,
        image: item.imageSnapshot ?? item.product?.images[0]?.url ?? null,
        variantLabel: item.variantSnapshot,
        quantity: item.quantity,
        unitPriceCents: item.unitPriceCents,
        totalCents: item.totalCents,
        deliveryType: item.deliveryType,
        fulfilled: Boolean(item.fulfilment),
        deliveredAt: item.fulfilment?.createdAt ?? null,
        delivery,
      }
    }),
    payment: order.payments[0]
      ? {
          provider: order.payments[0].provider,
          status: order.payments[0].status,
          amountCents: order.payments[0].amountCents,
          createdAt: order.payments[0].createdAt,
        }
      : null,
    timeline: buildTimeline(order),
  }
}

function buildTimeline(order: OrderWithItems) {
  const events: { label: string; at: Date | null }[] = [{ label: 'Order placed', at: order.createdAt }]
  if (order.paidAt) events.push({ label: 'Payment confirmed', at: order.paidAt })
  if (order.fulfilledAt) events.push({ label: 'Delivered', at: order.fulfilledAt })
  if (order.completedAt) events.push({ label: 'Completed', at: order.completedAt })
  if (order.cancelledAt) events.push({ label: 'Cancelled', at: order.cancelledAt })
  return events
}

export function maskName(name: string): string {
  const parts = name.trim().split(/\s+/)
  if (parts.length === 1) return parts[0] ?? 'Customer'
  const last = parts[parts.length - 1] ?? ''
  return `${parts.slice(0, -1).join(' ')} ${last.charAt(0).toUpperCase()}.`
}

export function maskEmail(email: string): string {
  const [local, domain] = email.split('@')
  if (!local || !domain) return 'hidden'
  return `${local.slice(0, 2)}${'•'.repeat(Math.max(2, local.length - 2))}@${domain}`
}
