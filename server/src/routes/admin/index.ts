import { Router } from 'express'
import type { Prisma } from '@prisma/client'
import { prisma } from '../../db.js'
import { asyncHandler, ApiError } from '../../http/errors.js'
import { requireAdmin } from '../../middleware/auth.js'
import { noStore } from '../../http/security.js'
import { parseBody } from '../../http/validate.js'
import { settingsSchema } from '../../validation.js'
import { getSettings } from '../../lib/settings.js'
import { audit } from '../../lib/audit.js'
import { adminCatalogRouter } from './catalog.js'
import { adminOrdersRouter } from './orders.js'
import { adminCommunityRouter } from './community.js'
import { adminPaymentsRouter } from './payments.js'
import { imageUpload, assertUploadedImage } from '../../lib/storage.js'
import { countEntries } from '../../lib/group.js'
import {
  accessCatalog,
  createAdminInvitation,
  cancelAdminInvitation,
  listAdministrators,
  listAdministratorInvitations,
  resendAdminInvitation,
  revokeAdministrator,
  setAdministratorStatus,
  updateAdministrator,
} from '../../lib/adminManagement.js'

export const adminRouter = Router()

adminRouter.use(requireAdmin, noStore)

// ── Dashboard / analytics ─────────────────────────────────────

function startOfToday() {
  const now = new Date()
  return new Date(now.getFullYear(), now.getMonth(), now.getDate())
}

function dayKey(date: Date) {
  return date.toISOString().slice(0, 10)
}

async function paidOrdersSince(since: Date) {
  return prisma.order.findMany({
    where: { createdAt: { gte: since } },
    select: { createdAt: true, totalCents: true, paymentStatus: true, status: true },
    orderBy: { createdAt: 'asc' },
  })
}

function seriesFrom(orders: { createdAt: Date; totalCents: number; paymentStatus: string }[], days: number) {
  const buckets = new Map<string, { date: string; revenueCents: number; orders: number }>()
  for (let index = days - 1; index >= 0; index -= 1) {
    const date = new Date()
    date.setDate(date.getDate() - index)
    const key = dayKey(date)
    buckets.set(key, { date: key, revenueCents: 0, orders: 0 })
  }
  for (const order of orders) {
    const key = dayKey(order.createdAt)
    const bucket = buckets.get(key)
    if (!bucket) continue
    bucket.orders += 1
    if (order.paymentStatus === 'PAID') bucket.revenueCents += order.totalCents
  }
  return [...buckets.values()]
}

adminRouter.get(
  '/dashboard',
  asyncHandler(async (_req, res) => {
    const since = new Date()
    since.setDate(since.getDate() - 29)

    const [
      revenue,
      todayOrders,
      totalOrders,
      pendingOrders,
      awaitingFulfilment,
      fulfilledOrders,
      totalCustomers,
      totalProducts,
      recentOrders,
      orders,
      statusCounts,
      topItems,
      lowStockProducts,
    ] = await Promise.all([
      prisma.order.aggregate({ where: { paymentStatus: 'PAID' }, _sum: { totalCents: true } }),
      prisma.order.count({ where: { createdAt: { gte: startOfToday() } } }),
      prisma.order.count(),
      prisma.order.count({ where: { status: 'PENDING_PAYMENT' } }),
      prisma.order.count({ where: { status: 'AWAITING_MANUAL_FULFILMENT' } }),
      prisma.order.count({ where: { status: { in: ['FULFILLED', 'COMPLETED'] } } }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
      prisma.product.count(),
      prisma.order.findMany({
        orderBy: { createdAt: 'desc' },
        take: 6,
        select: {
          id: true,
          orderNumber: true,
          customerName: true,
          status: true,
          paymentStatus: true,
          totalCents: true,
          createdAt: true,
          isDemo: true,
        },
      }),
      paidOrdersSince(since),
      prisma.order.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      prisma.orderItem.groupBy({
        by: ['productId', 'nameSnapshot'],
        where: { order: { paymentStatus: 'PAID' } },
        _sum: { quantity: true, totalCents: true },
        orderBy: { _sum: { totalCents: 'desc' } },
        take: 5,
      }),
      prisma.product.findMany({
        where: { status: 'PUBLISHED' },
        select: {
          id: true,
          name: true,
          slug: true,
          stockQty: true,
          lowStockAt: true,
          stockUnlimited: true,
          usesInventory: true,
          inventoryCount: true,
        },
      }),
    ])

    const lowStock = lowStockProducts
      .map((product) => {// eslint-disable-next-line @typescript-eslint/no-unused-vars
        const { usesInventory, inventoryCount, ...rest } = product
        const available = usesInventory ? inventoryCount : product.stockQty
        return { ...rest, available }
      })
      .filter((product) => !product.stockUnlimited && product.available <= Math.max(product.lowStockAt, 1))
      .sort((a, b) => a.available - b.available)
      .slice(0, 6)

    res.json({
      stats: {
        revenueCents: revenue._sum.totalCents ?? 0,
        todayOrders,
        totalOrders,
        pendingOrders,
        awaitingFulfilment,
        fulfilledOrders,
        totalCustomers,
        totalProducts,
        lowStockCount: lowStock.length,
      },
      series: seriesFrom(orders, 30),
      ordersByStatus: countEntries(statusCounts).map(({ key, count }) => ({ status: key, count })),
      topProducts: topItems.map((item) => ({
        productId: item.productId,
        name: item.nameSnapshot,
        quantity: item._sum.quantity ?? 0,
        revenueCents: item._sum.totalCents ?? 0,
      })),
      lowStock,
      recentOrders,
    })
  }),
)

adminRouter.get(
  '/analytics',
  asyncHandler(async (req, res) => {
    const days = Math.min(365, Math.max(7, Number.parseInt(String(req.query.days ?? '30'), 10) || 30))
    const since = new Date()
    since.setDate(since.getDate() - (days - 1))

    const [orders, statusCounts, paidRevenue, topProducts, revenueByCategory, newCustomers, couponUsage, paymentStats, lowStockProducts, totalCustomers] = await Promise.all([
      paidOrdersSince(since),
      prisma.order.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      prisma.order.aggregate({ where: { paymentStatus: 'PAID', createdAt: { gte: since } }, _sum: { totalCents: true } }),
      prisma.orderItem.groupBy({
        by: ['productId', 'nameSnapshot'],
        where: { order: { paymentStatus: 'PAID', createdAt: { gte: since } } },
        _sum: { quantity: true, totalCents: true },
        orderBy: { _sum: { totalCents: 'desc' } },
        take: 8,
      }),
      prisma.orderItem.findMany({
        where: { order: { paymentStatus: 'PAID', createdAt: { gte: since } } },
        select: { totalCents: true, product: { select: { category: { select: { name: true } } } } },
      }),
      prisma.user.count({ where: { role: 'CUSTOMER', createdAt: { gte: since } } }),
      prisma.coupon.findMany({
        where: { usedCount: { gt: 0 } },
        orderBy: { usedCount: 'desc' },
        take: 10,
        select: { id: true, code: true, type: true, value: true, usedCount: true, maxUses: true, isActive: true },
      }),
      prisma.payment.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
      prisma.product.findMany({
        where: { status: 'PUBLISHED', stockUnlimited: false, stockQty: { lte: 5 } },
        orderBy: { stockQty: 'asc' },
        take: 10,
        select: { id: true, name: true, stockQty: true, lowStockAt: true, usesInventory: true, inventoryCount: true },
      }),
      prisma.user.count({ where: { role: 'CUSTOMER' } }),
    ])

    const categoryTotals = new Map<string, number>()
    for (const item of revenueByCategory) {
      const name = item.product?.category.name ?? 'Uncategorised'
      categoryTotals.set(name, (categoryTotals.get(name) ?? 0) + item.totalCents)
    }

    res.json({
      days,
      series: seriesFrom(orders, days),
      revenueCents: paidRevenue._sum.totalCents ?? 0,
      newCustomers,
      ordersByStatus: countEntries(statusCounts).map(({ key, count }) => ({ status: key, count })),
      topProducts: topProducts.map((item) => ({
        productId: item.productId,
        name: item.nameSnapshot,
        quantity: item._sum.quantity ?? 0,
        revenueCents: item._sum.totalCents ?? 0,
      })),
      revenueByCategory: [...categoryTotals.entries()]
        .map(([name, revenueCents]) => ({ name, revenueCents }))
        .sort((a, b) => b.revenueCents - a.revenueCents),
      couponUsage: couponUsage.map((c) => ({
        id: c.id,
        code: c.code,
        type: c.type,
        value: c.value,
        usedCount: c.usedCount,
        maxUses: c.maxUses,
        isActive: c.isActive,
      })),
      paymentStats: countEntries(paymentStats).map(({ key, count }) => ({ status: key, count })),
      lowStockProducts: lowStockProducts.map((p) => ({
        id: p.id,
        name: p.name,
        stockQty: p.stockQty,
        lowStockAt: p.lowStockAt,
        usesInventory: p.usesInventory,
        inventoryCount: p.inventoryCount,
      })),
      totalCustomers,
    })
  }),
)

// ── Settings ──────────────────────────────────────────────────

adminRouter.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    res.json({ settings: await getSettings() })
  }),
)

adminRouter.patch(
  '/settings',
  asyncHandler(async (req, res) => {
    const body = parseBody(settingsSchema, req)
    const existing = await getSettings()
    const data = {
      storeName: body.storeName,
      tagline: body.tagline,
      logoUrl: body.logoUrl || null,
      faviconUrl: body.faviconUrl || null,
      announcement: body.announcement || null,
      announcementEnabled: body.announcementEnabled,
      announcementLink: body.announcementLink || null,
      supportEmail: body.supportEmail,
      footerNote: body.footerNote || null,
      currency: body.currency,
      currencySymbol: body.currencySymbol,
      guestCheckout: body.guestCheckout,
      maintenanceMode: body.maintenanceMode,
      socials: { ...((existing.socials as object) ?? {}), ...(body.socials ?? {}) },
      policies: { ...((existing.policies as object) ?? {}), ...(body.policies ?? {}) },
      homepage: { ...((existing.homepage as object) ?? {}), ...(body.homepage ?? {}) },
    }
    const settings = await prisma.adminSettings.upsert({
      where: { id: 'singleton' },
      create: { id: 'singleton', ...data },
      update: data,
    })
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'settings.updated',
      entityType: 'AdminSettings',
      entityId: 'singleton',
      metadata: { maintenanceMode: settings.maintenanceMode },
      ip: req.ip,
    })
    res.json({ settings })
  }),
)

// ── Audit log ─────────────────────────────────────────────────

adminRouter.get(
  '/audit',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const entityType = String(req.query.entityType ?? '').trim()
    const where: Prisma.AuditLogWhereInput = entityType ? { entityType } : {}
    const [total, entries] = await prisma.$transaction([
      prisma.auditLog.count({ where }),
      prisma.auditLog.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * 30,
        take: 30,
        include: { actor: { select: { name: true, email: true } } },
      }),
    ])
    res.json({
      entries: entries.map((entry) => ({
        id: entry.id,
        action: entry.action,
        entityType: entry.entityType,
        entityId: entry.entityId,
        metadata: entry.metadata,
        actor: entry.actor ? { name: entry.actor.name, email: entry.actor.email } : { name: entry.actorEmail ?? 'system', email: null },
        ip: entry.ip,
        createdAt: entry.createdAt,
      })),
      pagination: { page, perPage: 30, total, pages: Math.max(1, Math.ceil(total / 30)) },
    })
  }),
)

// ── Image upload ──────────────────────────────────────────────

adminRouter.post(
  '/uploads',
  imageUpload.single('file'),
  asyncHandler(async (req, res) => {
    if (!req.file) throw ApiError.badRequest('Choose an image to upload.')
    try {
      assertUploadedImage(req.file.path)
    } catch (error) {
      throw error
    }
    res.status(201).json({
      url: `/uploads/${req.file.filename}`,
      fileName: req.file.originalname,
      size: req.file.size,
    })
  }),
)

adminRouter.use(adminCatalogRouter)
adminRouter.use(adminOrdersRouter)
adminRouter.use(adminCommunityRouter)
adminRouter.use(adminPaymentsRouter)

// ── Administrator management ──────────────────────────────────

adminRouter.get(
  '/administrators',
  asyncHandler(async (req, res) => {
    const administrators = await listAdministrators()
    res.json({ administrators })
  }),
)

adminRouter.get(
  '/administrators/invitations',
  asyncHandler(async (req, res) => {
    const invitations = await listAdministratorInvitations()
    res.json({ invitations })
  }),
)

adminRouter.get(
  '/administrators/access-catalog',
  asyncHandler(async (_req, res) => {
    res.json(await accessCatalog())
  }),
)

adminRouter.post(
  '/administrators/invitations',
  asyncHandler(async (req, res) => {
    const body = parseBody(
      (await import('../../validation.js')).adminInvitationSchema,
      req,
    )
    const result = await createAdminInvitation(req.auth!.user, body, req.ip)
    res.status(201).json(result)
  }),
)

adminRouter.post(
  '/administrators/invitations/:id/resend',
  asyncHandler(async (req, res) => {
    const result = await resendAdminInvitation(req.auth!.user, req.params.id as string, req.ip)
    res.json(result)
  }),
)

adminRouter.post(
  '/administrators/invitations/:id/cancel',
  asyncHandler(async (req, res) => {
    const result = await cancelAdminInvitation(req.auth!.user, req.params.id as string, req.ip)
    res.json(result)
  }),
)

adminRouter.patch(
  '/administrators/:id',
  asyncHandler(async (req, res) => {
    const { adminAccessUpdateSchema } = await import('../../validation.js')
    const body = parseBody(adminAccessUpdateSchema, req)
    const result = await updateAdministrator(req.auth!.user, req.params.id as string, body, req.ip)
    res.json(result)
  }),
)

adminRouter.post(
  '/administrators/:id/suspend',
  asyncHandler(async (req, res) => {
    const { adminStatusSchema } = await import('../../validation.js')
    const body = parseBody(adminStatusSchema, req)
    const result = await setAdministratorStatus(req.auth!.user, req.params.id as string, 'suspend', body.confirmEmail, req.ip)
    res.json(result)
  }),
)

adminRouter.post(
  '/administrators/:id/reactivate',
  asyncHandler(async (req, res) => {
    const { adminStatusSchema } = await import('../../validation.js')
    const body = parseBody(adminStatusSchema, req)
    const result = await setAdministratorStatus(req.auth!.user, req.params.id as string, 'reactivate', body.confirmEmail, req.ip)
    res.json(result)
  }),
)

adminRouter.delete(
  '/administrators/:id',
  asyncHandler(async (req, res) => {
    const { adminStatusSchema } = await import('../../validation.js')
    const body = parseBody(adminStatusSchema, req)
    const result = await revokeAdministrator(req.auth!.user, req.params.id as string, body.confirmEmail, req.ip)
    res.json(result)
  }),
)
