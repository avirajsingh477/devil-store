import { Router } from 'express'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../db.js'
import { env } from '../../env.js'
import { asyncHandler, ApiError } from '../../http/errors.js'
import { parseBody, parseParams } from '../../http/validate.js'
import {
  adminReviewActionSchema,
  adminTicketActionSchema,
  couponInputSchema,
  faqInputSchema,
  ticketReplySchema,
} from '../../validation.js'
import { audit } from '../../lib/audit.js'
import { sendMail } from '../../lib/mailer.js'
import { countMap } from '../../lib/group.js'
import { ticketReplyEmail } from '../../lib/emails.js'

export const adminCommunityRouter = Router()

const idParams = z.object({ id: z.string().min(3).max(60) })

async function recalculateRating(productId: string) {
  const stats = await prisma.review.aggregate({
    where: { productId, status: 'APPROVED' },
    _avg: { rating: true },
    _count: { _all: true },
  })
  await prisma.product.update({
    where: { id: productId },
    data: { ratingAvg: stats._avg.rating ?? 0, ratingCount: stats._count._all },
  })
}

// ── Reviews ───────────────────────────────────────────────────

adminCommunityRouter.get(
  '/reviews',
  asyncHandler(async (req, res) => {
    const status = String(req.query.status ?? '').trim()
    const rating = Number.parseInt(String(req.query.rating ?? ''), 10)
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const where: Prisma.ReviewWhereInput = {}
    if (status) where.status = status as Prisma.ReviewWhereInput['status']
    if (!Number.isNaN(rating)) where.rating = rating

    const [total, reviews, counts] = await prisma.$transaction([
      prisma.review.count({ where }),
      prisma.review.findMany({
        where,
        orderBy: [{ status: 'asc' }, { createdAt: 'desc' }],
        skip: (page - 1) * 20,
        take: 20,
        include: {
          product: { select: { id: true, name: true, slug: true } },
          user: { select: { id: true, name: true, email: true } },
          order: { select: { orderNumber: true, id: true } },
        },
      }),
      prisma.review.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
    ])

    res.json({
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        body: review.body,
        status: review.status,
        isVerified: review.isVerified,
        isDemo: review.isDemo,
        adminNote: review.adminNote,
        createdAt: review.createdAt,
        authorName: review.authorName,
        authorEmail: review.user?.email ?? null,
        product: review.product,
        orderNumber: review.order?.orderNumber ?? null,
        orderId: review.order?.id ?? null,
      })),
      counts: countMap(counts),
      pagination: { page, perPage: 20, total, pages: Math.max(1, Math.ceil(total / 20)) },
    })
  }),
)

adminCommunityRouter.post(
  '/reviews/:id/action',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { action, note } = parseBody(adminReviewActionSchema, req)
    const review = await prisma.review.findUnique({ where: { id } })
    if (!review) throw ApiError.notFound('Review not found')

    if (action === 'delete') {
      await prisma.review.delete({ where: { id } })
    } else {
      await prisma.review.update({
        where: { id },
        data: {
          status: action === 'approve' ? 'APPROVED' : 'REJECTED',
          publishedAt: action === 'approve' ? new Date() : review.publishedAt,
          adminNote: note || review.adminNote,
        },
      })
    }
    await recalculateRating(review.productId)
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: `review.${action}`,
      entityType: 'Review',
      entityId: id,
      metadata: { productId: review.productId, rating: review.rating },
      ip: req.ip,
    })
    res.json({ ok: true })
  }),
)

// ── FAQs ──────────────────────────────────────────────────────

adminCommunityRouter.get(
  '/faqs',
  asyncHandler(async (_req, res) => {
    const faqs = await prisma.fAQ.findMany({
      orderBy: [{ productId: 'asc' }, { position: 'asc' }],
      include: { product: { select: { id: true, name: true } } },
    })
    res.json({
      faqs: faqs.map((faq) => ({
        id: faq.id,
        question: faq.question,
        answer: faq.answer,
        position: faq.position,
        isPublished: faq.isPublished,
        productId: faq.productId,
        productName: faq.product?.name ?? null,
        updatedAt: faq.updatedAt,
      })),
    })
  }),
)

adminCommunityRouter.post(
  '/faqs',
  asyncHandler(async (req, res) => {
    const body = parseBody(faqInputSchema, req)
    if (body.productId) {
      const product = await prisma.product.findUnique({ where: { id: body.productId } })
      if (!product) throw ApiError.badRequest('That product does not exist.')
    }
    const faq = await prisma.fAQ.create({
      data: {
        question: body.question,
        answer: body.answer,
        productId: body.productId || null,
        position: body.position,
        isPublished: body.isPublished,
      },
    })
    res.status(201).json({ faq })
  }),
)

adminCommunityRouter.patch(
  '/faqs/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const body = parseBody(faqInputSchema, req)
    const faq = await prisma.fAQ.update({
      where: { id },
      data: {
        question: body.question,
        answer: body.answer,
        productId: body.productId || null,
        position: body.position,
        isPublished: body.isPublished,
      },
    })
    res.json({ faq })
  }),
)

adminCommunityRouter.delete(
  '/faqs/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    await prisma.fAQ.delete({ where: { id } })
    res.json({ ok: true })
  }),
)

adminCommunityRouter.post(
  '/faqs/reorder',
  asyncHandler(async (req, res) => {
    const { ids } = parseBody(z.object({ ids: z.array(z.string().min(3).max(60)).min(1).max(200) }), req)
    await prisma.$transaction(ids.map((id, index) => prisma.fAQ.update({ where: { id }, data: { position: index } })))
    res.json({ ok: true })
  }),
)

// ── Coupons ───────────────────────────────────────────────────

adminCommunityRouter.get(
  '/coupons',
  asyncHandler(async (_req, res) => {
    const coupons = await prisma.coupon.findMany({ orderBy: { createdAt: 'desc' } })
    res.json({
      coupons: coupons.map((coupon) => ({
        id: coupon.id,
        code: coupon.code,
        description: coupon.description,
        type: coupon.type,
        value: coupon.value,
        minSubtotalCents: coupon.minSubtotalCents,
        maxUses: coupon.maxUses,
        usedCount: coupon.usedCount,
        perCustomerLimit: coupon.perCustomerLimit,
        firstOrderOnly: coupon.firstOrderOnly,
        stackable: coupon.stackable,
        startsAt: coupon.startsAt,
        expiresAt: coupon.expiresAt,
        isActive: coupon.isActive,
        createdAt: coupon.createdAt,
      })),
    })
  }),
)

adminCommunityRouter.post(
  '/coupons',
  asyncHandler(async (req, res) => {
    const body = parseBody(couponInputSchema, req)
    const code = body.code.trim().toUpperCase()
    const clash = await prisma.coupon.findUnique({ where: { code } })
    if (clash) throw ApiError.conflict('A coupon with that code already exists.')
    const coupon = await prisma.coupon.create({
      data: {
        code,
        description: body.description || null,
        type: body.type,
        value: Math.round(body.value),
        minSubtotalCents: body.minSubtotalCents,
        maxUses: body.maxUses ?? null,
        perCustomerLimit: body.perCustomerLimit ?? 1,
        firstOrderOnly: body.firstOrderOnly ?? false,
        stackable: body.stackable ?? false,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        isActive: body.isActive,
        ...(body.allowedProductIds && body.allowedProductIds.length > 0
          ? { allowedProducts: { create: body.allowedProductIds.map((productId) => ({ productId })) } }
          : {}),
        ...(body.allowedCategoryIds && body.allowedCategoryIds.length > 0
          ? { allowedCategories: { create: body.allowedCategoryIds.map((categoryId) => ({ categoryId })) } }
          : {}),
      },
    })
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'coupon.created',
      entityType: 'Coupon',
      entityId: coupon.id,
      metadata: { code: coupon.code },
    })
    res.status(201).json({ coupon })
  }),
)

adminCommunityRouter.patch(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const body = parseBody(couponInputSchema, req)
    // Update allowed products/categories
    await prisma.couponProduct.deleteMany({ where: { couponId: id } })
    await prisma.couponCategory.deleteMany({ where: { couponId: id } })
    const coupon = await prisma.coupon.update({
      where: { id },
      data: {
        code: body.code.trim().toUpperCase(),
        description: body.description || null,
        type: body.type,
        value: Math.round(body.value),
        minSubtotalCents: body.minSubtotalCents,
        maxUses: body.maxUses ?? null,
        perCustomerLimit: body.perCustomerLimit ?? 1,
        firstOrderOnly: body.firstOrderOnly ?? false,
        stackable: body.stackable ?? false,
        startsAt: body.startsAt ? new Date(body.startsAt) : null,
        expiresAt: body.expiresAt ? new Date(body.expiresAt) : null,
        isActive: body.isActive,
        ...(body.allowedProductIds && body.allowedProductIds.length > 0
          ? { allowedProducts: { create: body.allowedProductIds.map((productId) => ({ productId })) } }
          : {}),
        ...(body.allowedCategoryIds && body.allowedCategoryIds.length > 0
          ? { allowedCategories: { create: body.allowedCategoryIds.map((categoryId) => ({ categoryId })) } }
          : {}),
      },
    })
    res.json({ coupon })
  }),
)

adminCommunityRouter.delete(
  '/coupons/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    await prisma.coupon.delete({ where: { id } })
    res.json({ ok: true })
  }),
)

// ── Support tickets ───────────────────────────────────────────

adminCommunityRouter.get(
  '/tickets',
  asyncHandler(async (req, res) => {
    const status = String(req.query.status ?? '').trim()
    const where: Prisma.SupportTicketWhereInput = status ? { status: status as Prisma.SupportTicketWhereInput['status'] } : {}
    const tickets = await prisma.supportTicket.findMany({
      where,
      orderBy: [{ status: 'asc' }, { updatedAt: 'desc' }],
      include: {
        _count: { select: { messages: true } },
        user: { select: { id: true, name: true, email: true } },
        order: { select: { orderNumber: true, id: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1 },
      },
    })
    res.json({
      tickets: tickets.map((ticket) => ({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        status: ticket.status,
        priority: ticket.priority,
        name: ticket.name,
        email: ticket.email,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        messageCount: ticket._count.messages,
        customer: ticket.user,
        order: ticket.order,
        lastMessage: ticket.messages[0]
          ? { body: ticket.messages[0].body, authorRole: ticket.messages[0].authorRole, createdAt: ticket.messages[0].createdAt }
          : null,
      })),
    })
  }),
)

adminCommunityRouter.get(
  '/tickets/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const ticket = await prisma.supportTicket.findFirst({
      where: { OR: [{ id }, { ticketNumber: id }] },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        user: { select: { id: true, name: true, email: true, createdAt: true } },
        order: { select: { id: true, orderNumber: true, status: true, totalCents: true } },
      },
    })
    if (!ticket) throw ApiError.notFound('Ticket not found')
    res.json({ ticket })
  }),
)

adminCommunityRouter.post(
  '/tickets/:id/messages',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { body } = parseBody(ticketReplySchema, req)
    const ticket = await prisma.supportTicket.findFirst({ where: { OR: [{ id }, { ticketNumber: id }] } })
    if (!ticket) throw ApiError.notFound('Ticket not found')

    await prisma.$transaction([
      prisma.supportMessage.create({
        data: {
          ticketId: ticket.id,
          authorId: req.auth!.user.id,
          authorRole: 'ADMIN',
          authorName: req.auth!.user.name,
          body,
        },
      }),
      prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: 'PENDING' } }),
    ])

    await sendMail({
      to: ticket.email,
      ...ticketReplyEmail({
        name: ticket.name,
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        url: `${env.appUrl}/account/support/${ticket.ticketNumber}`,
      }),
    }).catch((error) => console.error('[support] reply email failed', error))

    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'ticket.replied',
      entityType: 'SupportTicket',
      entityId: ticket.id,
      metadata: { ticketNumber: ticket.ticketNumber },
    })
    res.status(201).json({ ok: true })
  }),
)

adminCommunityRouter.patch(
  '/tickets/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { status } = parseBody(adminTicketActionSchema, req)
    const ticket = await prisma.supportTicket.update({ where: { id }, data: { status } })
    res.json({ ticket: { id: ticket.id, status: ticket.status } })
  }),
)
