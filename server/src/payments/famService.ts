import type { Prisma } from '@prisma/client'
import { ApiError } from '../http/errors.js'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { audit } from '../lib/audit.js'
import { autoDeliverOrderItems } from '../lib/autoDelivery.js'
import { maskEmail } from '../lib/orders.js'
import { createFamOrder, FamGatewayError, verifyFamOrder, type FamVerification } from './famGateway.js'
import { getFamGateway, isFamCheckoutReady, toInrPaise } from './famConfig.js'

/**
 * FAM Gateway payment lifecycle.
 *
 * Money is only ever recognised from (a) the authoritative verify-order call or
 * (b) a webhook whose HMAC signature matched. A browser redirect or the client
 * claiming success changes nothing.
 */

export type FamPayableOrder = {
  id: string
  orderNumber: string
  status: string
  paymentStatus: string
  totalCents: number
  currency: string
  email: string
  customerName: string
  phone: string | null
}

/**
 * Create (or reuse) a hosted checkout session for an unpaid order.
 * Reuses a live pending session so a page refresh does not strand a QR code.
 */
export async function createFamSessionForOrder(order: FamPayableOrder) {
  const config = await getFamGateway()
  if (!config.enabled || !config.configured) {
    throw new ApiError(503, 'FAM Gateway is not available right now. Please choose another payment method.', 'gateway_unavailable')
  }
  if (!isFamCheckoutReady(config)) {
    throw new ApiError(
      503,
      'FAM Gateway needs a store-currency → INR rate before it can create UPI sessions.',
      'gateway_not_ready',
    )
  }
  if (order.paymentStatus === 'PAID' || order.status === 'CANCELLED' || order.status === 'REFUNDED') {
    throw ApiError.conflict('This order can no longer be paid online.')
  }

  const now = new Date()
  const existing = await prisma.famTransaction.findFirst({
    where: { orderId: order.id, status: 'PENDING', expiresAt: { gt: now } },
    orderBy: { createdAt: 'desc' },
  })
  if (existing?.checkoutUrl) {
    return { transaction: existing, checkoutUrl: existing.checkoutUrl, reused: true as const }
  }

  const amountInrPaise = toInrPaise(order.totalCents, order.currency, config.inrPerUnit)
  if (amountInrPaise < 100) {
    throw ApiError.badRequest('The order total is below the ₹1 minimum for UPI payments.')
  }

  let session
  try {
    session = await createFamOrder({
      apiKey: config.apiKey ?? '',
      endpoint: config.endpoint,
      amountInr: amountInrPaise / 100,
      customerName: order.customerName,
      customerEmail: order.email,
      customerPhone: order.phone ?? undefined,
      redirectUrl: `${env.appUrl}/pay/${order.orderNumber}`,
      webhookUrl: config.webhookUrl,
    })
  } catch (error) {
    if (error instanceof FamGatewayError) {
      await audit({
        action: 'fam.session_failed',
        entityType: 'Order',
        entityId: order.id,
        orderId: order.id,
        metadata: { orderNumber: order.orderNumber, status: error.status ?? null, code: error.code ?? null },
      })
      throw new ApiError(502, error.message, error.code ?? 'gateway_error')
    }
    throw error
  }

  const transaction = await prisma.famTransaction.create({
    data: {
      orderId: order.id,
      orderNumber: order.orderNumber,
      gatewayOrderId: session.gatewayOrderId,
      checkoutUrl: session.checkoutUrl,
      amountCents: order.totalCents,
      currency: order.currency,
      amountInrPaise,
      status: 'PENDING',
      gatewayStatus: 'pending',
      customerRef: maskEmail(order.email),
      expiresAt: session.expiresAt,
    },
  })

  await audit({
    action: 'fam.session_created',
    entityType: 'Order',
    entityId: order.id,
    orderId: order.id,
    metadata: {
      orderNumber: order.orderNumber,
      gatewayOrderId: session.gatewayOrderId,
      amountInrPaise,
      environment: config.environment,
    },
  })

  return { transaction, checkoutUrl: session.checkoutUrl, reused: false as const }
}

export type ConfirmFamResult =
  | 'settled'
  | 'duplicate'
  | 'amount_mismatch'
  | 'cancelled'
  | 'unknown_order'

/**
 * Mark a transaction (and its order) paid exactly once. The conditional update
 * on `status != SUCCESS` is the idempotency gate: concurrent webhooks and a
 * verification poll can all arrive, only one wins.
 */
export async function confirmFamPayment(params: {
  transactionId: string
  orderId: string | null
  amountInrPaise: number
  gatewayAmountInr: number | null
  gatewayTransactionId: string | null
  utr: string | null
  gatewayStatus: string
  source: 'webhook' | 'verification'
  ip?: string | null
}): Promise<ConfirmFamResult> {
  if (params.gatewayAmountInr === null) return 'amount_mismatch'
  const receivedPaise = Math.round(params.gatewayAmountInr * 100)
  if (receivedPaise !== params.amountInrPaise) {
    await audit({
      action: 'fam.amount_mismatch',
      entityType: 'FamTransaction',
      entityId: params.transactionId,
      orderId: params.orderId,
      metadata: {
        expectedPaise: params.amountInrPaise,
        receivedPaise,
        source: params.source,
      },
      ip: params.ip ?? null,
    })
    return 'amount_mismatch'
  }

  const now = new Date()
  const outcome = await prisma.$transaction(async (tx) => {
    const claim = await tx.famTransaction.updateMany({
      where: { id: params.transactionId, status: { not: 'SUCCESS' } },
      data: {
        status: 'SUCCESS',
        gatewayStatus: params.gatewayStatus,
        transactionId: params.gatewayTransactionId,
        utr: params.utr,
        paidAt: now,
      },
    })
    if (claim.count === 0) return 'duplicate' as ConfirmFamResult

    if (!params.orderId) return 'unknown_order' as ConfirmFamResult

    const order = await tx.order.findUnique({
      where: { id: params.orderId },
      include: { items: { include: { fulfilment: true } } },
    })
    if (!order) return 'unknown_order' as ConfirmFamResult

    if (order.status === 'CANCELLED' || order.status === 'REFUNDED' || order.paymentStatus === 'REFUNDED') {
      return 'cancelled' as ConfirmFamResult
    }

    if (order.paymentStatus !== 'PAID') {
      const allFulfilled = order.items.length > 0 && order.items.every((item) => item.fulfilment)
      await tx.order.update({
        where: { id: order.id },
        data: {
          paymentStatus: 'PAID',
          status: allFulfilled ? 'FULFILLED' : 'AWAITING_MANUAL_FULFILMENT',
          paidAt: now,
          paymentReference: params.gatewayTransactionId ?? params.utr,
          ...(allFulfilled ? { fulfilledAt: now } : {}),
        },
      })
      await tx.payment.updateMany({
        where: { orderId: order.id, status: { not: 'PAID' } },
        data: { status: 'PAID', providerRef: params.gatewayTransactionId ?? params.utr },
      })
      for (const item of order.items) {
        if (item.productId) {
          await tx.product.update({
            where: { id: item.productId },
            data: { salesCount: { increment: item.quantity } },
          })
        }
      }
    }

    return 'settled' as ConfirmFamResult
  })

  if (outcome === 'settled' && params.orderId) {
    await audit({
      action: 'fam.payment_confirmed',
      entityType: 'Order',
      entityId: params.orderId,
      orderId: params.orderId,
      metadata: {
        gatewayTransactionId: params.gatewayTransactionId,
        utr: params.utr,
        amountInrPaise: params.amountInrPaise,
        source: params.source,
      },
      ip: params.ip ?? null,
    })
    autoDeliverOrderItems(params.orderId, null).catch((error) => {
      console.error('[fam] auto-delivery failed for order', params.orderId, error)
    })
  }

  return outcome
}

function applyVerification(
  transaction: { id: string; orderId: string | null; amountInrPaise: number },
  verification: FamVerification,
  ip?: string | null,
) {
  return confirmFamPayment({
    transactionId: transaction.id,
    orderId: transaction.orderId,
    amountInrPaise: transaction.amountInrPaise,
    gatewayAmountInr: verification.amountInr,
    gatewayTransactionId: verification.transactionId,
    utr: verification.utr,
    gatewayStatus: verification.gatewayStatus,
    source: 'verification',
    ip,
  })
}

/**
 * Ask FAM for the authoritative status of each open session for this order.
 * Returns the (possibly updated) order so the payment page can render from
 * server state only.
 */
export async function syncFamOrder(orderId: string, ip?: string | null) {
  const config = await getFamGateway()
  const transactions = await prisma.famTransaction.findMany({
    where: { orderId },
    orderBy: { createdAt: 'desc' },
  })

  let lastResult: ConfirmFamResult | 'pending' | 'unconfigured' | 'unreachable' = 'pending'
  let message: string | null = null

  if (!config.configured) {
    return { transactions, result: 'unconfigured' as const, message: 'FAM Gateway credentials are not configured.' }
  }

  for (const transaction of transactions) {
    if (transaction.status !== 'PENDING') continue
    if (transaction.expiresAt && transaction.expiresAt.getTime() < Date.now() - 60_000) {
      // A session older than its documented lifetime can no longer be paid.
      await prisma.famTransaction.update({
        where: { id: transaction.id },
        data: { status: 'EXPIRED', gatewayStatus: 'expired' },
      })
      lastResult = 'pending'
      continue
    }

    try {
      const verification = await verifyFamOrder({
        apiKey: config.apiKey ?? '',
        endpoint: config.endpoint,
        gatewayOrderId: transaction.gatewayOrderId,
      })

      if (verification.status === 'SUCCESS') {
        lastResult = await applyVerification(transaction, verification, ip)
      } else if (verification.status === 'EXPIRED') {
        await prisma.famTransaction.update({
          where: { id: transaction.id },
          data: { status: 'EXPIRED', gatewayStatus: 'expired' },
        })
        lastResult = 'pending'
      } else {
        await prisma.famTransaction.update({
          where: { id: transaction.id },
          data: { gatewayStatus: verification.gatewayStatus },
        })
        lastResult = 'pending'
      }
    } catch (error) {
      if (error instanceof FamGatewayError) {
        if (error.code === 'not_found') {
          await prisma.famTransaction.update({
            where: { id: transaction.id },
            data: { status: 'EXPIRED', gatewayStatus: 'not_found', lastError: error.message },
          })
        } else if (error.code === 'unauthorized') {
          await prisma.famTransaction.update({
            where: { id: transaction.id },
            data: { gatewayStatus: 'unauthorized', lastError: error.message },
          })
          return {
            transactions: await prisma.famTransaction.findMany({ where: { orderId }, orderBy: { createdAt: 'desc' } }),
            result: 'unreachable' as const,
            message: error.message,
          }
        } else {
          message = error.message
          lastResult = 'unreachable'
        }
      } else {
        message = 'Could not reach FAM Gateway. Try again in a moment.'
        lastResult = 'unreachable'
      }
    }
  }

  const refreshed = await prisma.famTransaction.findMany({
    where: { orderId },
    orderBy: { createdAt: 'desc' },
  })
  return { transactions: refreshed, result: lastResult, message }
}

/** Persist a webhook delivery attempt with its verification outcome. */
export async function recordFamEvent(input: {
  gatewayOrderId?: string | null
  eventType: string
  status: string
  signatureValid: boolean
  result: string
  message?: string | null
  payload?: unknown
  ip?: string | null
}) {
  try {
    await prisma.famWebhookEvent.create({
      data: {
        gatewayOrderId: input.gatewayOrderId ?? null,
        eventType: input.eventType.slice(0, 80),
        status: input.status.slice(0, 40),
        signatureValid: input.signatureValid,
        result: input.result,
        message: input.message?.slice(0, 500) ?? null,
        payload: (input.payload ?? undefined) as Prisma.InputJsonValue | undefined,
        ip: input.ip ?? null,
      },
    })
  } catch (error) {
    console.error('[fam] could not store webhook event', error)
  }
}

/** Public shape for the payment page — no credentials, no internal notes. */
export function serialiseFamTransaction(transaction: {
  gatewayOrderId: string
  status: string
  gatewayStatus: string | null
  amountInrPaise: number
  expiresAt: Date | null
  paidAt: Date | null
  transactionId: string | null
  utr: string | null
  createdAt: Date
} | null) {
  if (!transaction) return null
  return {
    gatewayOrderId: transaction.gatewayOrderId,
    status: transaction.status,
    gatewayStatus: transaction.gatewayStatus,
    amountInrPaise: transaction.amountInrPaise,
    expiresAt: transaction.expiresAt,
    paidAt: transaction.paidAt,
    createdAt: transaction.createdAt,
    reference: transaction.transactionId ?? transaction.utr,
  }
}
