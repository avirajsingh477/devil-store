import { Router } from 'express'
import type { DeliveryType } from '@prisma/client'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { parseBody } from '../http/validate.js'
import { checkoutSchema } from '../validation.js'
import { getOrCreateCart, quoteCart } from '../lib/cart.js'
import { getSettings } from '../lib/settings.js'
import { nextOrderNumber } from '../lib/identifiers.js'
import { randomToken } from '../lib/crypto.js'
import {
  availableProvidersForCheckout,
  resolveProvider,
} from '../payments/index.js'
import { formatCents } from '../lib/money.js'
import { sendMail } from '../lib/mailer.js'
import { orderReceivedEmail } from '../lib/emails.js'
import { audit } from '../lib/audit.js'
import { canViewOrder, orderInclude, serializeOrder } from '../lib/orders.js'
import { baseCookieOptions, CART_COOKIE, ORDER_ACCESS_COOKIE } from '../middleware/auth.js'
import { writeLimiter } from '../http/rateLimit.js'
import { noStore } from '../http/security.js'

export const ordersRouter = Router()
const ORDER_ACCESS_TTL = 30 * 24 * 60 * 60 * 1000

ordersRouter.use(noStore)

ordersRouter.get(
  '/payment-methods',
  asyncHandler(async (_req, res) => {
    const providers = await availableProvidersForCheckout()
    res.json({
      providers: providers.map((provider) => ({
        id: provider.id,
        label: provider.label,
        description: provider.description,
        instructions: provider.instructions,
        kind: provider.kind,
      })),
    })
  }),
)

ordersRouter.post(
  '/',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const data = parseBody(checkoutSchema, req)
    const normalizedEmail = data.email.trim().toLowerCase()
    const settings = await getSettings()
    if (!env.storeOpen || settings.maintenanceMode) {
      throw new ApiError(503, 'The store is temporarily closed for new orders.', 'store_closed')
    }
    if (!req.auth && !settings.guestCheckout) {
      throw ApiError.unauthorized('Please sign in to place an order.')
    }
    if (req.auth && env.requireEmailVerification && !req.auth.user.emailVerifiedAt) {
      throw ApiError.forbidden('Confirm your email address before checking out.')
    }

    const provider = await resolveProvider(data.paymentProvider)
    const cart = await getOrCreateCart(req, res)
    const quote = await quoteCart(cart)

    if (quote.items.length === 0) throw ApiError.badRequest('Your cart is empty.')
    if (quote.hasIssues) {
      throw new ApiError(409, 'Some items in your cart need attention before checkout.', 'cart_issues', {
        items: quote.items.filter((line) => line.issue).map((line) => ({ name: line.name, issue: line.issue })),
      })
    }
    if (quote.coupon?.code && !quote.coupon.valid) {
      throw new ApiError(400, quote.coupon.message ?? 'Your coupon is no longer valid.', 'invalid_coupon')
    }

    // Re-verify availability inside the transaction: stock can change between
    // the quote and the order being written.
    const coupon = cart.couponCode
      ? await prisma.coupon.findUnique({ where: { code: cart.couponCode.toUpperCase() } })
      : null

    const guestToken = req.auth ? null : randomToken(24)
    const order = await prisma.$transaction(async (tx) => {
      for (const line of quote.items) {
        const product = await tx.product.findUnique({
          where: { id: line.productId },
          select: { stockQty: true, stockUnlimited: true, usesInventory: true },
        })
        if (!product) throw new ApiError(409, `${line.name} is no longer available.`, 'unavailable')
        if (line.variantId) {
          const variant = await tx.productVariant.findUnique({ where: { id: line.variantId }, select: { stockQty: true } })
          if (!variant || variant.stockQty < line.quantity) {
            throw new ApiError(409, `Only ${variant?.stockQty ?? 0} of ${line.name} left in stock.`, 'insufficient_stock')
          }
        } else if (!product.stockUnlimited) {
          const inventory = product.usesInventory
            ? await tx.inventoryItem.count({ where: { productId: line.productId, status: 'AVAILABLE' } })
            : product.stockQty
          const available = inventory
          if (available < line.quantity) {
            throw new ApiError(409, `Only ${available} of ${line.name} left in stock.`, 'insufficient_stock')
          }
        }
      }

      const orderNumber = await nextOrderNumber(tx)
      const created = await tx.order.create({
        data: {
          orderNumber,
          userId: req.auth?.user.id ?? null,
          email: normalizedEmail,
          customerName: data.name,
          phone: data.phone || null,
          company: data.company || null,
          country: data.country || null,
          customerNote: data.note || null,
          subtotalCents: quote.subtotalCents,
          discountCents: quote.discountCents,
          totalCents: quote.totalCents,
          currency: quote.currency,
          couponCode: quote.coupon?.valid ? quote.coupon.code : null,
          couponId: quote.coupon?.valid ? coupon?.id ?? null : null,
          paymentProvider: provider.id,
          isGuest: !req.auth,
          guestToken,
          items: {
            create: quote.items.map((line) => ({
              productId: line.productId,
              variantId: line.variantId,
              nameSnapshot: line.name,
              slugSnapshot: line.slug,
              imageSnapshot: line.image,
              variantSnapshot: line.variantLabel,
              deliveryType: line.deliveryType as DeliveryType,
              unitPriceCents: line.unitPriceCents,
              quantity: line.quantity,
              totalCents: line.totalCents,
            })),
          },
          payments: {
            create: {
              provider: provider.id,
              status: 'UNPAID',
              amountCents: quote.totalCents,
              currency: quote.currency,
            },
          },
        },
        include: orderInclude,
      })

      if (quote.coupon?.valid && coupon) {
        await tx.coupon.update({ where: { id: coupon.id }, data: { usedCount: { increment: 1 } } })
        await tx.couponUsage.create({
          data: {
            couponId: coupon.id,
            userId: req.auth?.user.id ?? null,
            orderId: created.id,
          },
        })
      }
      await tx.cartItem.deleteMany({ where: { cartId: cart.id } })
      await tx.cart.update({ where: { id: cart.id }, data: { couponCode: null } })
      return created
    })

    if (!req.auth) {
      res.cookie(ORDER_ACCESS_COOKIE, guestToken, { ...baseCookieOptions, maxAge: ORDER_ACCESS_TTL })
      res.clearCookie(CART_COOKIE, baseCookieOptions)
    }

    await audit({
      actorId: req.auth?.user.id,
      actorEmail: req.auth?.user.email ?? normalizedEmail,
      action: 'order.created',
      entityType: 'Order',
      entityId: order.id,
      orderId: order.id,
      metadata: { orderNumber: order.orderNumber, totalCents: order.totalCents, provider: provider.id },
      ip: req.ip,
    })

    const mail = orderReceivedEmail({
      name: order.customerName,
      orderNumber: order.orderNumber,
      total: formatCents(order.totalCents, order.currency),
      items: order.items.map((item) => ({
        name: item.nameSnapshot,
        quantity: item.quantity,
        total: formatCents(item.totalCents, order.currency),
      })),
      url: `${env.appUrl}/orders/${order.orderNumber}`,
      manualInstructions: provider.instructions,
    })
    await sendMail({ to: order.email, ...mail }).catch((error) => console.error('[orders] confirmation email failed', error))

    res.status(201).json({
      order: serializeOrder(order, { includeDelivery: true }),
      payment: {
        provider: provider.id,
        label: provider.label,
        instructions: provider.instructions,
        reference: order.orderNumber,
      },
    })
  }),
)

ordersRouter.get(
  '/:orderNumber',
  asyncHandler(async (req, res) => {
    const order = await prisma.order.findUnique({
      where: { orderNumber: String(req.params.orderNumber) },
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

    res.json({ order: serializeOrder(order, { includeDelivery: true }) })
  }),
)
