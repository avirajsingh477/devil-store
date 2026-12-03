import { Router } from 'express'
import { prisma } from '../db.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { parseBody } from '../http/validate.js'
import { changePasswordSchema, profileSchema } from '../validation.js'
import { requireAuth, revokeAllSessions } from '../middleware/auth.js'
import { hashPassword, verifyPassword, decryptSecret } from '../lib/crypto.js'
import { orderInclude, serializeOrder } from '../lib/orders.js'
import { writeLimiter } from '../http/rateLimit.js'
import { noStore } from '../http/security.js'
import { audit } from '../lib/audit.js'

export const accountRouter = Router()

accountRouter.use(requireAuth, noStore)

accountRouter.get(
  '/overview',
  asyncHandler(async (req, res) => {
    const userId = req.auth!.user.id
    const [orders, totalOrders, openTickets, pendingDeliveries, wishlistCount] = await Promise.all([
      prisma.order.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 5,
        include: orderInclude,
      }),
      prisma.order.count({ where: { userId } }),
      prisma.supportTicket.count({ where: { userId, status: { in: ['OPEN', 'PENDING', 'CUSTOMER_REPLY'] } } }),
      prisma.order.count({
        where: {
          userId,
          items: { some: { fulfilment: null } },
          status: { in: ['PAID', 'PROCESSING', 'AWAITING_MANUAL_FULFILMENT'] },
        },
      }),
      prisma.wishlistItem.count({ where: { userId } }),
    ])

    const deliveredItems = await prisma.orderItem.findMany({
      where: { order: { userId }, fulfilment: { isNot: null } },
      orderBy: { order: { createdAt: 'desc' } },
      take: 4,
      include: {
        fulfilment: { select: { createdAt: true } },
        product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
      },
    })

    res.json({
      stats: { totalOrders, openTickets, pendingDeliveries, wishlistCount },
      recentOrders: orders.map((order) => serializeOrder(order, { includeDelivery: false })),
      recentProducts: deliveredItems.map((item) => ({
        id: item.id,
        name: item.nameSnapshot,
        slug: item.slugSnapshot,
        image: item.imageSnapshot ?? item.product?.images[0]?.url ?? null,
        deliveredAt: item.fulfilment?.createdAt ?? null,
        orderId: item.orderId,
      })),
    })
  }),
)

accountRouter.get(
  '/orders',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const perPage = 10
    const where = { userId: req.auth!.user.id }
    const [total, orders] = await prisma.$transaction([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
        include: orderInclude,
      }),
    ])
    res.json({
      orders: orders.map((order) => serializeOrder(order, { includeDelivery: false })),
      pagination: { page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) },
    })
  }),
)

accountRouter.get(
  '/products',
  asyncHandler(async (req, res) => {
    const items = await prisma.orderItem.findMany({
      where: { order: { userId: req.auth!.user.id }, fulfilment: { isNot: null } },
      orderBy: { order: { createdAt: 'desc' } },
      include: {
        fulfilment: true,
        order: { select: { orderNumber: true, createdAt: true } },
        product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
      },
    })
    res.json({
      items: items.map((item) => ({
        id: item.id,
        name: item.nameSnapshot,
        slug: item.slugSnapshot,
        image: item.imageSnapshot ?? item.product?.images[0]?.url ?? null,
        orderNumber: item.order.orderNumber,
        deliveredAt: item.fulfilment?.createdAt ?? null,
        deliveryType: item.deliveryType,
        hasFile: Boolean(item.fulfilment?.filePath),
      })),
    })
  }),

  // License keys for purchased products
  accountRouter.get('/license-keys',
  asyncHandler(async (req, res) => {
    const userId = req.auth!.user.id

    // Find all paid orders for this user with fulfilled items
    const orders = await prisma.order.findMany({
      where: {
        userId,
        paymentStatus: 'PAID',
        status: 'FULFILLED',
        items: {
          some: { fulfilment: { isNot: null } },
        },
      },
      include: {
        items: {
          include: {
            product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
            fulfilment: true,
          },
        },
      },
      orderBy: { createdAt: 'desc' },
    })

    // Collect all license keys from fulfilled orders
    const keys: Array<{
      id: string
      name: string
      slug: string
      orderNumber: string
      productName: string
      purchaseDate: string
      key: string
      deliveredAt: string | null
    }> = []

    for (const order of orders) {
      for (const item of order.items) {
        if (item.fulfilment && item.fulfilment.payloadEncrypted) {
          try {
            const key = decryptSecret(item.fulfilment.payloadEncrypted)
            keys.push({
              id: item.id,
              name: item.nameSnapshot,
              slug: item.slugSnapshot,
              orderNumber: order.orderNumber,
              productName: item.product?.name ?? 'Unknown product',
              purchaseDate: order.createdAt.toISOString(),
              key,
              deliveredAt: item.fulfilment.createdAt.toISOString(),
            })
          } catch (decryptError) {
            console.error('[license-keys] Failed to decrypt key:', decryptError)
            // Store encrypted placeholder if decryption fails
            keys.push({
              id: item.id,
              name: item.nameSnapshot,
              slug: item.slugSnapshot,
              orderNumber: order.orderNumber,
              productName: item.product?.name ?? 'Unknown product',
              purchaseDate: order.createdAt.toISOString(),
              key: '•••••••••••••••• encrypted (decryption failed)',
              deliveredAt: item.fulfilment?.createdAt?.toISOString() ?? null,
            })
          }
        } else {
          keys.push({
            id: item.id,
            name: item.nameSnapshot,
            slug: item.slugSnapshot,
            orderNumber: order.orderNumber,
            productName: item.product?.name ?? 'Unknown product',
                          purchaseDate: order.createdAt.toISOString(),
              key: 'Not delivered',
              deliveredAt: item.fulfilment?.createdAt?.toISOString() ?? null,
          })
        }
      }
    }

    res.json({ keys })
  }))
)

accountRouter.patch(
  '/profile',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const data = parseBody(profileSchema, req)
    const user = await prisma.user.update({
      where: { id: req.auth!.user.id },
      data: { name: data.name, phone: data.phone || null },
    })
    res.json({ user: { id: user.id, name: user.name, email: user.email, phone: user.phone } })
  }),
)

accountRouter.post(
  '/password',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const data = parseBody(changePasswordSchema, req)
    const user = await prisma.user.findUniqueOrThrow({ where: { id: req.auth!.user.id } })
    if (!(await verifyPassword(data.currentPassword, user.passwordHash))) {
      throw new ApiError(400, 'Your current password is incorrect.', 'invalid_password')
    }
    await prisma.user.update({ where: { id: user.id }, data: { passwordHash: await hashPassword(data.password) } })
    await revokeAllSessions(user.id)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'account.password_changed',
      entityType: 'User',
      entityId: user.id,
      ip: req.ip,
    })
    res.json({ ok: true, message: 'Password updated. Please sign in again on your other devices.' })
  }),
)
