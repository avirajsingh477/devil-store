import { Router, type Request, type Response } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { parseBody } from '../http/validate.js'
import { noStore } from '../http/security.js'
import { writeLimiter } from '../http/rateLimit.js'
import { canViewOrder, maskEmail, orderInclude, serializeOrder } from '../lib/orders.js'
import { ORDER_ACCESS_COOKIE } from '../middleware/auth.js'
import { getFamGateway, isFamCheckoutReady, toInrPaise } from '../payments/famConfig.js'
import { verifyFamSignature } from '../payments/famGateway.js'
import {
  confirmFamPayment,
  createFamSessionForOrder,
  recordFamEvent,
  serialiseFamTransaction,
  syncFamOrder,
} from '../payments/famService.js'

export const paymentsRouter = Router()
paymentsRouter.use(noStore)

const orderNumberBody = z.object({ orderNumber: z.string().trim().min(3).max(40) })

/** Load an order only if this visitor may see it (customer, guest token or admin). */
async function loadViewableOrder(req: Request, orderNumber: string) {
  const order = await prisma.order.findUnique({
    where: { orderNumber },
    include: orderInclude,
  })
  if (!order) throw ApiError.notFound('Order not found')

  const guestToken = req.cookies?.[ORDER_ACCESS_COOKIE] as string | undefined
  const allowed = canViewOrder(order, {
    userId: req.auth?.user.id,
    isAdmin: req.auth?.user.isAdmin ?? false,
    guestToken: guestToken ?? null,
  })
  if (!allowed) throw ApiError.notFound('Order not found')
  return order
}

async function paymentPayload(order: Awaited<ReturnType<typeof loadViewableOrder>>, extra?: { message?: string | null }) {
  const config = await getFamGateway()
  const transaction = await prisma.famTransaction.findFirst({
    where: { orderId: order.id },
    orderBy: { createdAt: 'desc' },
  })

  return {
    order: serializeOrder(order, { includeDelivery: true }),
    gateway: {
      provider: 'fam',
      label: 'FAM Gateway',
      enabled: config.enabled,
      configured: config.configured,
      ready: isFamCheckoutReady(config),
      environment: config.environment,
      webhookUrl: config.webhookUrl,
      expectedInrPaise:
        config.inrPerUnit > 0 ? toInrPaise(order.totalCents, order.currency, config.inrPerUnit) : null,
      transaction: serialiseFamTransaction(transaction),
      message: extra?.message ?? null,
    },
  }
}

paymentsRouter.get(
  '/fam/order/:orderNumber',
  asyncHandler(async (req, res) => {
    const order = await loadViewableOrder(req, String(req.params.orderNumber))
    res.json(await paymentPayload(order))
  }),
)

paymentsRouter.post(
  '/fam/session',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const { orderNumber } = parseBody(orderNumberBody, req)
    const order = await loadViewableOrder(req, orderNumber)
    const session = await createFamSessionForOrder(order)
    const refreshed = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: orderInclude })
    res.json({
      checkoutUrl: session.checkoutUrl,
      reused: session.reused,
      ...(await paymentPayload(refreshed)),
    })
  }),
)

/**
 * Server-side verification poll. The browser may ask, but only FAM's
 * verify-order response (or a signed webhook) can settle the payment.
 */
paymentsRouter.post(
  '/fam/verify',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const { orderNumber } = parseBody(orderNumberBody, req)
    const order = await loadViewableOrder(req, orderNumber)
    if (order.paymentStatus === 'PAID') {
      res.json(await paymentPayload(order))
      return
    }

    const sync = await syncFamOrder(order.id, req.ip)
    const refreshed = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: orderInclude })
    res.json({
      ...(await paymentPayload(refreshed, { message: sync.message })),
      verification: sync.result,
    })
  }),
)

type FamWebhookBody = {
  event?: string
  status?: string
  order_id?: string
  transaction_id?: string
  utr?: string
  amount?: number | string
  payable_amount?: number | string
  sender_name?: string
}

function bodyNumber(value: number | string | undefined): number | null {
  if (value === undefined || value === null || value === '') return null
  const parsed = Number(value)
  return Number.isFinite(parsed) ? parsed : null
}

/**
 * Instant Payment Notification.
 *
 * Security: HMAC-SHA256 over the raw body using the merchant API key
 * (`X-FamGateway-Signature`). Invalid signatures are rejected with 401 and are
 * never processed. Processing is idempotent — a repeated delivery cannot pay an
 * order twice or restock/deliver twice.
 */
export async function famWebhookHandler(req: Request, res: Response) {
  const payload = (req.body ?? {}) as FamWebhookBody
  const gatewayOrderId = typeof payload.order_id === 'string' ? payload.order_id : null
  const eventType = typeof payload.event === 'string' ? payload.event : 'payment.success'
  const status = typeof payload.status === 'string' ? payload.status.toLowerCase() : ''

  const config = await getFamGateway()
  if (!config.configured || !config.apiKey) {
    await recordFamEvent({
      gatewayOrderId,
      eventType,
      status,
      signatureValid: false,
      result: 'unconfigured',
      message: 'No FAM Gateway API key is configured, so the webhook cannot be verified.',
      payload,
      ip: req.ip,
    })
    res.status(503).json({ error: 'Gateway not configured' })
    return
  }

  const rawBody = (req as typeof req & { rawBody?: Buffer }).rawBody
  if (!rawBody) {
    await recordFamEvent({
      gatewayOrderId,
      eventType,
      status,
      signatureValid: false,
      result: 'invalid_payload',
      message: 'Raw request body was unavailable for signature verification.',
      payload,
      ip: req.ip,
    })
    res.status(400).json({ error: 'Invalid webhook payload' })
    return
  }

  const signature = req.get('x-famgateway-signature')
  if (!verifyFamSignature(rawBody, signature, config.apiKey)) {
    await recordFamEvent({
      gatewayOrderId,
      eventType,
      status,
      signatureValid: false,
      result: 'invalid_signature',
      message: 'Webhook signature did not match the configured API key.',
      payload,
      ip: req.ip,
    })
    res.status(401).json({ error: 'Invalid webhook signature' })
    return
  }

  if (!gatewayOrderId) {
    await recordFamEvent({
      eventType,
      status,
      signatureValid: true,
      result: 'invalid_payload',
      message: 'Webhook did not include an order_id.',
      payload,
      ip: req.ip,
    })
    res.status(400).json({ error: 'Missing order_id' })
    return
  }

  const transaction = await prisma.famTransaction.findUnique({ where: { gatewayOrderId } })
  if (!transaction) {
    await recordFamEvent({
      gatewayOrderId,
      eventType,
      status,
      signatureValid: true,
      result: 'unknown_order',
      message: 'No local transaction matches this gateway order id.',
      payload,
      ip: req.ip,
    })
    // Acknowledge so the gateway stops retrying something we can never match.
    res.json({ ok: true, matched: false })
    return
  }

  if (status !== 'success') {
    const nextStatus = status === 'failed' || status === 'cancelled' || status === 'expired' ? status.toUpperCase() : null
    if (nextStatus && transaction.status !== 'SUCCESS') {
      await prisma.famTransaction.update({
        where: { id: transaction.id },
        data: { status: nextStatus, gatewayStatus: status },
      })
    }
    await recordFamEvent({
      gatewayOrderId,
      eventType,
      status,
      signatureValid: true,
      result: 'ignored',
      message: `Non-success notification (${status || 'unknown'}) received.`,
      payload,
      ip: req.ip,
    })
    res.json({ ok: true })
    return
  }

  const amount = bodyNumber(payload.payable_amount) ?? bodyNumber(payload.amount)
  const result = await confirmFamPayment({
    transactionId: transaction.id,
    orderId: transaction.orderId,
    amountInrPaise: transaction.amountInrPaise,
    gatewayAmountInr: amount,
    gatewayTransactionId: typeof payload.transaction_id === 'string' ? payload.transaction_id : null,
    utr: typeof payload.utr === 'string' ? payload.utr : null,
    gatewayStatus: 'success',
    source: 'webhook',
    ip: req.ip,
  })

  await recordFamEvent({
    gatewayOrderId,
    eventType,
    status,
    signatureValid: true,
    result,
    message:
      result === 'amount_mismatch'
        ? `Amount mismatch: expected ${transaction.amountInrPaise} paise, received ${amount === null ? 'none' : Math.round(amount * 100)} paise.`
        : result === 'cancelled'
          ? 'Payment arrived for a cancelled order — manual refund required.'
          : result === 'duplicate'
            ? 'Webhook replay: this payment was already processed.'
            : null,
    payload,
    ip: req.ip,
  })

  res.json({ ok: true, result })
}

/** Customer-facing reference: masked email only, never full payment details. */
export function customerReference(email: string): string {
  return maskEmail(email)
}
