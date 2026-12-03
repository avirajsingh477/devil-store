import { Router } from 'express'
import { Prisma, type OrderStatus } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../db.js'
import { env } from '../../env.js'
import { asyncHandler, ApiError } from '../../http/errors.js'
import { parseBody, parseParams } from '../../http/validate.js'
import { adminOrderActionSchema, fulfilSchema } from '../../validation.js'
import { orderInclude, serializeOrder } from '../../lib/orders.js'
import { decryptSecret, encryptSecret } from '../../lib/crypto.js'
import { sendMail } from '../../lib/mailer.js'
import { deliveryEmail } from '../../lib/emails.js'
import { audit } from '../../lib/audit.js'
import { deliveryUpload, assertUploadedDelivery, relativeUploadPath, removeFileQuietly } from '../../lib/storage.js'
import { formatCents } from '../../lib/money.js'
import { syncInventoryCounts } from '../../lib/inventory.js'
import { autoDeliverOrderItems } from '../../lib/autoDelivery.js'
import { countMap } from '../../lib/group.js'

export const adminOrdersRouter = Router()

const idParams = z.object({ id: z.string().min(5).max(60), itemId: z.string().min(5).max(60).optional() })

adminOrdersRouter.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const perPage = Math.min(50, Math.max(1, Number.parseInt(String(req.query.perPage ?? '20'), 10) || 20))
    const status = String(req.query.status ?? '').trim()
    const paymentStatus = String(req.query.paymentStatus ?? '').trim()
    const search = String(req.query.search ?? '').trim()

    const where: Prisma.OrderWhereInput = {}
    if (status) where.status = status as OrderStatus
    if (paymentStatus) where.paymentStatus = paymentStatus as Prisma.OrderWhereInput['paymentStatus']
    if (search) {
      where.OR = [
        { orderNumber: { contains: search, mode: 'insensitive' } },
        { email: { contains: search, mode: 'insensitive' } },
        { customerName: { contains: search, mode: 'insensitive' } },
      ]
    }

    const [total, orders, statusCounts] = await prisma.$transaction([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
        include: {
          items: { select: { id: true, nameSnapshot: true, quantity: true, totalCents: true, fulfilment: { select: { id: true } } } },
          user: { select: { id: true, name: true, email: true } },
        },
      }),
      prisma.order.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
    ])

    res.json({
      orders: orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        customerName: order.customerName,
        email: order.email,
        userId: order.userId,
        status: order.status,
        paymentStatus: order.paymentStatus,
        totalCents: order.totalCents,
        currency: order.currency,
        isGuest: order.isGuest,
        isDemo: order.isDemo,
        createdAt: order.createdAt,
        itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
        items: order.items.map((item) => ({
          id: item.id,
          name: item.nameSnapshot,
          quantity: item.quantity,
          totalCents: item.totalCents,
          fulfilled: Boolean(item.fulfilment),
        })),
        fulfilledCount: order.items.filter((item) => item.fulfilment).length,
        totalItems: order.items.length,
      })),
      statusCounts: countMap(statusCounts),
      pagination: { page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) },
    })
  }),
)

adminOrdersRouter.get(
  '/orders/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderNumber: id }] },
      include: {
        ...orderInclude,
        user: { select: { id: true, name: true, email: true, createdAt: true, status: true } },
        coupon: { select: { code: true, type: true, value: true } },
      },
    })
    if (!order) throw ApiError.notFound('Order not found')

    const productIds = order.items.map((item) => item.productId).filter((value): value is string => Boolean(value))
    const inventoryCounts = await prisma.inventoryItem.groupBy({
      by: ['productId'],
      where: { productId: { in: productIds }, status: 'AVAILABLE' },
      _count: { _all: true },
    })
    const auditTrail = await prisma.auditLog.findMany({
      where: { orderId: order.id },
      orderBy: { createdAt: 'desc' },
      take: 30,
      include: { actor: { select: { name: true, email: true } } },
    })

    res.json({
      order: serializeOrder(order, { includeDelivery: true }),
      internalNote: order.internalNote,
      customer: order.user,
      inventory: inventoryCounts.map((row) => ({ productId: row.productId, available: row._count._all })),
      audit: auditTrail.map((entry) => ({
        id: entry.id,
        action: entry.action,
        actor: entry.actor?.name ?? entry.actorEmail ?? 'system',
        metadata: entry.metadata,
        createdAt: entry.createdAt,
      })),
    })
  }),
)

const STATUS_AFTER_PAYMENT: OrderStatus = 'AWAITING_MANUAL_FULFILMENT'

adminOrdersRouter.post(
  '/orders/:id/action',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { action, note } = parseBody(adminOrderActionSchema, req)
    const order = await prisma.order.findFirst({
      where: { OR: [{ id }, { orderNumber: id }] },
      include: { items: { include: { fulfilment: true } } },
    })
    if (!order) throw ApiError.notFound('Order not found')

    const allFulfilled = order.items.length > 0 && order.items.every((item) => item.fulfilment)
    const now = new Date()

    const next: { status?: OrderStatus; paymentStatus?: 'PAID' | 'REFUNDED' | 'UNPAID'; extra?: Prisma.OrderUpdateInput } = {}

    switch (action) {
      case 'mark_paid': {
        if (order.paymentStatus === 'PAID') throw ApiError.conflict('This order is already marked as paid.')
        if (order.status === 'CANCELLED' || order.status === 'REFUNDED') {
          throw ApiError.conflict('Cancelled or refunded orders cannot be marked as paid.')
        }
        next.paymentStatus = 'PAID'
        next.status = allFulfilled ? 'FULFILLED' : STATUS_AFTER_PAYMENT
        next.extra = { paidAt: now }
        break
      }
      case 'mark_processing': {
        if (order.paymentStatus !== 'PAID') throw ApiError.conflict('Confirm the payment first.')
        next.status = allFulfilled ? 'FULFILLED' : 'PROCESSING'
        break
      }
      case 'cancel': {
        if (['FULFILLED', 'COMPLETED', 'REFUNDED'].includes(order.status)) {
          throw ApiError.conflict('Delivered orders cannot be cancelled. Issue a refund instead.')
        }
        next.status = 'CANCELLED'
        next.extra = { cancelledAt: now }
        break
      }
      case 'refund': {
        if (order.paymentStatus !== 'PAID') throw ApiError.conflict('Only paid orders can be refunded.')
        next.status = 'REFUNDED'
        next.paymentStatus = 'REFUNDED'
        break
      }
      case 'complete': {
        if (order.paymentStatus === 'REFUNDED') {
          throw ApiError.conflict('Refunded orders cannot be completed. Reopen the order after resolving the payment.')
        }
        if (order.status !== 'FULFILLED' && !allFulfilled) throw ApiError.conflict('Fulfil every item before completing the order.')
        next.status = 'COMPLETED'
        next.extra = { completedAt: now }
        break
      }
      case 'reopen': {
        if (order.paymentStatus !== 'PAID') throw ApiError.conflict('Only paid orders can be reopened.')
        next.status = allFulfilled ? 'FULFILLED' : STATUS_AFTER_PAYMENT
        break
      }
    }

    const updated = await prisma.$transaction(async (tx) => {
      const result = await tx.order.update({
        where: { id: order.id },
        data: {
          ...(next.status ? { status: next.status } : {}),
          ...(next.paymentStatus ? { paymentStatus: next.paymentStatus } : {}),
          ...(next.extra ?? {}),
          ...(note ? { internalNote: note } : {}),
        },
      })
      if (next.paymentStatus === 'PAID') {
        await tx.payment.updateMany({
          where: { orderId: order.id, status: { not: 'PAID' } },
          data: { status: 'PAID' },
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
      if (next.paymentStatus === 'REFUNDED') {
        await tx.payment.updateMany({ where: { orderId: order.id }, data: { status: 'REFUNDED' } })
      }
      if (note) {
        await tx.order.update({
          where: { id: order.id },
          data: { internalNote: `${order.internalNote ? `${order.internalNote}\n` : ''}${note}` },
        })
      }
      return result
    })

    // Trigger auto-delivery when payment is confirmed.
    if (next.paymentStatus === 'PAID') {
      autoDeliverOrderItems(order.id, req.auth!.user.id).catch((error) => {
        console.error('[auto-delivery] Failed for order', order.id, error)
      })
    }

    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: `order.${action}`,
      entityType: 'Order',
      entityId: order.id,
      orderId: order.id,
      metadata: { orderNumber: order.orderNumber, status: updated.status, note: note || null },
      ip: req.ip,
    })

    res.json({ order: { id: updated.id, orderNumber: updated.orderNumber, status: updated.status, paymentStatus: updated.paymentStatus } })
  }),
)

adminOrdersRouter.patch(
  '/orders/:id/note',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { note } = parseBody(z.object({ note: z.string().max(2000) }), req)
    const order = await prisma.order.update({
      where: { id },
      data: { internalNote: note || null },
    })
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'order.note_updated',
      entityType: 'Order',
      entityId: order.id,
      orderId: order.id,
    })
    res.json({ ok: true })
  }),
)

/**
 * Manual fulfilment — the core operational workflow.
 * Accepts a text payload (key, authorised credentials, activation info), an
 * existing inventory item, and/or a downloadable attachment. Every path writes
 * an encrypted fulfilment record exactly once per order item.
 */
adminOrdersRouter.post(
  '/orders/:id/items/:itemId/fulfil',
  deliveryUpload.single('file'),
  asyncHandler(async (req, res) => {
    const { id, itemId } = parseParams(idParams, req)
    const body = parseBody(fulfilSchema, req)
    const file = req.file
    try {
      const order = await prisma.order.findFirst({
        where: { OR: [{ id }, { orderNumber: id }] },
        include: { items: { include: { fulfilment: true } } },
      })
      if (!order) throw ApiError.notFound('Order not found')
      const item = order.items.find((candidate) => candidate.id === itemId)
      if (!item) throw ApiError.notFound('That item is not part of this order.')

      if (order.paymentStatus !== 'PAID') {
        throw new ApiError(409, 'Confirm the payment before delivering this order.', 'payment_required')
      }
      if (item.fulfilment) {
        throw new ApiError(409, 'This item has already been fulfilled. Duplicate fulfilment is blocked.', 'already_fulfilled')
      }
      if (file) assertUploadedDelivery(file.path, file.originalname)

      let payload = body.payload || ''
      if (body.inventoryItemId) {
        const inventory = await prisma.inventoryItem.findUnique({ where: { id: body.inventoryItemId } })
        if (!inventory || inventory.productId !== item.productId) {
          throw ApiError.badRequest('That inventory entry does not belong to this product.')
        }
        if (inventory.status !== 'AVAILABLE') throw ApiError.conflict('That inventory entry is no longer available.')
        payload = decryptSecret(inventory.encryptedValue)
      }
      if (!payload.trim() && !file) {
        throw ApiError.badRequest('Provide delivery details or attach a file.')
      }

      const result = await prisma.$transaction(async (tx) => {
        if (body.inventoryItemId && item.productId) {
          const claim = await tx.inventoryItem.updateMany({
            where: { id: body.inventoryItemId, productId: item.productId, status: 'AVAILABLE' },
            data: { status: 'SOLD', orderItemId: item.id, soldAt: new Date() },
          })
          if (claim.count !== 1) throw ApiError.conflict('That inventory entry was claimed by another order.')
          await syncInventoryCounts(tx, item.productId)
        }

        const fulfilment = await tx.fulfilment.create({
          data: {
            orderItemId: item.id,
            method: body.inventoryItemId ? 'AUTO_KEY' : 'MANUAL',
            payloadEncrypted: payload ? encryptSecret(payload) : null,
            instructions: body.instructions || null,
            fileName: file?.originalname ?? null,
            filePath: file ? relativeUploadPath(file.path) : null,
            fileSize: file?.size ?? null,
            downloadLimit: body.downloadLimit ?? null,
            downloadExpiresAt: body.downloadExpiresAt ? new Date(body.downloadExpiresAt) : null,
            internalNote: body.internalNote || null,
            fulfilledById: req.auth!.user.id,
          },
        })

        const remaining = await tx.orderItem.count({ where: { orderId: order.id, fulfilment: null } })
        const fullyDelivered = remaining === 0
        const updatedOrder = await tx.order.update({
          where: { id: order.id },
          data: {
            status: fullyDelivered ? 'FULFILLED' : 'AWAITING_MANUAL_FULFILMENT',
            fulfilledAt: fullyDelivered ? new Date() : order.fulfilledAt,
          },
        })
        return { fulfilment, updatedOrder, fullyDelivered }
      })

      const refreshed = await prisma.order.findUniqueOrThrow({ where: { id: order.id }, include: orderInclude })

      if (body.sendEmail) {
        const mail = deliveryEmail({
          name: order.customerName,
          orderNumber: order.orderNumber,
          items: refreshed.items.map((entry) => ({ name: entry.nameSnapshot, hasFile: Boolean(entry.fulfilment?.filePath) })),
          url: `${env.appUrl}/account/orders/${order.orderNumber}`,
        })
        const { delivered } = await sendMail({ to: order.email, ...mail }).catch((error) => {
          console.error('[fulfilment] delivery email failed', error)
          return { delivered: false }
        })
        if (delivered) {
          await prisma.fulfilment.update({ where: { id: result.fulfilment.id }, data: { deliveredEmailSentAt: new Date() } })
        }
      }

      await audit({
        actorId: req.auth!.user.id,
        actorEmail: req.auth!.user.email,
        action: 'order.item_fulfilled',
        entityType: 'Order',
        entityId: order.id,
        orderId: order.id,
        metadata: {
          orderNumber: order.orderNumber,
          item: item.nameSnapshot,
          method: body.inventoryItemId ? 'inventory' : 'manual',
          hasFile: Boolean(file),
          orderStatus: result.updatedOrder.status,
          total: formatCents(order.totalCents, order.currency),
        },
        ip: req.ip,
      })

      res.status(201).json({
        ok: true,
        orderStatus: result.updatedOrder.status,
        fulfilledAt: result.fulfilment.createdAt,
        remainingItems: refreshed.items.filter((entry) => !entry.fulfilment).length,
      })
    } catch (error) {
      if (file) removeFileQuietly(file.path)
      if (error instanceof Prisma.PrismaClientKnownRequestError && error.code === 'P2002') {
        throw new ApiError(409, 'This item has already been fulfilled.', 'already_fulfilled')
      }
      throw error
    }
  }),
)

adminOrdersRouter.get(
  '/customers',
  asyncHandler(async (req, res) => {
    const search = String(req.query.search ?? '').trim()
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const where: Prisma.UserWhereInput = search
      ? {
          OR: [
            { email: { contains: search, mode: 'insensitive' } },
            { name: { contains: search, mode: 'insensitive' } },
          ],
        }
      : {}
    const [total, users] = await prisma.$transaction([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * 20,
        take: 20,
        include: {
          _count: { select: { orders: true, reviews: true, tickets: true } },
          orders: {
            where: { paymentStatus: 'PAID' },
            select: { totalCents: true },
          },
        },
      }),
    ])
    res.json({
      customers: users.map((user) => ({
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        emailVerified: Boolean(user.emailVerifiedAt),
        createdAt: user.createdAt,
        orderCount: user._count.orders,
        reviewCount: user._count.reviews,
        ticketCount: user._count.tickets,
        totalSpentCents: user.orders.reduce((sum, order) => sum + order.totalCents, 0),
      })),
      pagination: { page, perPage: 20, total, pages: Math.max(1, Math.ceil(total / 20)) },
    })
  }),
)

adminOrdersRouter.get(
  '/customers/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const user = await prisma.user.findUnique({
      where: { id },
      include: {
        orders: {
          orderBy: { createdAt: 'desc' },
          take: 20,
          include: { items: { select: { nameSnapshot: true, quantity: true } } },
        },
        tickets: { orderBy: { updatedAt: 'desc' }, take: 10, select: { ticketNumber: true, subject: true, status: true, updatedAt: true } },
      },
    })
    if (!user) throw ApiError.notFound('Customer not found')
    const paid = user.orders.filter((order) => order.paymentStatus === 'PAID')
    res.json({
      customer: {
        id: user.id,
        name: user.name,
        email: user.email,
        role: user.role,
        status: user.status,
        suspendedReason: user.suspendedReason,
        emailVerified: Boolean(user.emailVerifiedAt),
        phone: user.phone,
        createdAt: user.createdAt,
        orderCount: user.orders.length,
        totalSpentCents: paid.reduce((sum, order) => sum + order.totalCents, 0),
      },
      orders: user.orders.map((order) => ({
        id: order.id,
        orderNumber: order.orderNumber,
        status: order.status,
        paymentStatus: order.paymentStatus,
        totalCents: order.totalCents,
        createdAt: order.createdAt,
        itemCount: order.items.reduce((sum, item) => sum + item.quantity, 0),
      })),
      tickets: user.tickets,
    })
  }),
)

adminOrdersRouter.post(
  '/customers/:id/action',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { action, reason } = parseBody(
      z.object({ action: z.enum(['suspend', 'activate']), reason: z.string().max(300).optional().or(z.literal('')) }),
      req,
    )
    const user = await prisma.user.findUnique({ where: { id } })
    if (!user) throw ApiError.notFound('Customer not found')
    if (user.role === 'MAIN_OWNER' || user.role === 'SECOND_OWNER' || user.role === 'CO_OWNER') throw ApiError.forbidden('Administrator accounts cannot be suspended here.')

    const updated = await prisma.user.update({
      where: { id },
      data:
        action === 'suspend'
          ? { status: 'SUSPENDED', suspendedReason: reason || 'Account suspended by an administrator.' }
          : { status: 'ACTIVE', suspendedReason: null },
    })
    if (action === 'suspend') await prisma.session.deleteMany({ where: { userId: id } })

    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: `customer.${action}`,
      entityType: 'User',
      entityId: id,
      metadata: { reason: reason || null },
      ip: req.ip,
    })
    res.json({ user: { id: updated.id, status: updated.status } })
  }),
)

