import { Router } from 'express'
import { prisma } from '../db.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { parseBody } from '../http/validate.js'
import { reviewSchema } from '../validation.js'
import { requireAuth } from '../middleware/auth.js'
import { writeLimiter } from '../http/rateLimit.js'
import { maskName } from '../lib/orders.js'
import { audit } from '../lib/audit.js'

export const reviewsRouter = Router()

reviewsRouter.post(
  '/',
  requireAuth,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const data = parseBody(reviewSchema, req)
    const user = req.auth!.user
    const product = await prisma.product.findFirst({ where: { id: data.productId, status: 'PUBLISHED' } })
    if (!product) throw ApiError.notFound('Product not found')

    const existing = await prisma.review.findFirst({ where: { productId: product.id, userId: user.id } })
    if (existing) throw new ApiError(409, 'You have already reviewed this product.', 'already_reviewed')

    // Verified purchase: the customer owns a paid order item for this product.
    const purchase = await prisma.orderItem.findFirst({
      where: {
        productId: product.id,
        order: {
          userId: user.id,
          paymentStatus: 'PAID',
          status: { in: ['PAID', 'PROCESSING', 'AWAITING_MANUAL_FULFILMENT', 'FULFILLED', 'COMPLETED'] },
        },
      },
      include: { review: true },
    })
    const reviewable = purchase && !purchase.review ? purchase : null

    const review = await prisma.review.create({
      data: {
        productId: product.id,
        userId: user.id,
        orderId: reviewable?.orderId ?? null,
        orderItemId: reviewable?.id ?? null,
        authorName: user.name,
        rating: data.rating,
        title: data.title || null,
        body: data.body,
        isVerified: Boolean(reviewable),
        status: 'PENDING',
      },
    })

    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'review.submitted',
      entityType: 'Review',
      entityId: review.id,
      metadata: { productId: product.id, rating: data.rating, verified: review.isVerified },
      ip: req.ip,
    })

    res.status(201).json({
      review: {
        id: review.id,
        rating: review.rating,
        title: review.title,
        body: review.body,
        status: review.status,
        isVerified: review.isVerified,
        createdAt: review.createdAt,
      },
      message: 'Thanks! Your review is waiting for moderation.',
    })
  }),
)

reviewsRouter.patch(
  '/:id',
  requireAuth,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const id = req.params.id
    const user = req.auth!.user
    const review = await prisma.review.findFirst({ where: { id, userId: user.id } })
    if (!review) throw ApiError.notFound('Review not found')
    const data = parseBody(reviewSchema, req)
    // If the review was already approved, mark it as pending again for re-moderation
    const updated = await prisma.review.update({
      where: { id },
      data: {
        rating: data.rating,
        title: data.title || null,
        body: data.body,
        status: review.status === 'APPROVED' ? 'PENDING' : review.status,
        publishedAt: review.status === 'APPROVED' ? null : review.publishedAt,
      },
    })
    // Recalculate product rating
    const stats = await prisma.review.aggregate({
      where: { productId: review.productId, status: 'APPROVED' },
      _avg: { rating: true },
      _count: { _all: true },
    })
    await prisma.product.update({
      where: { id: review.productId },
      data: { ratingAvg: stats._avg.rating ?? 0, ratingCount: stats._count._all },
    })
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'review.updated',
      entityType: 'Review',
      entityId: id,
      metadata: { productId: review.productId, rating: data.rating },
      ip: req.ip,
    })
    res.json({
      review: {
        id: updated.id,
        rating: updated.rating,
        title: updated.title,
        body: updated.body,
        status: updated.status,
        isVerified: updated.isVerified,
        createdAt: updated.createdAt,
      },
    })
  }),
)

reviewsRouter.get(
  '/mine',
  requireAuth,
  asyncHandler(async (req, res) => {
    const reviews = await prisma.review.findMany({
      where: { userId: req.auth!.user.id },
      orderBy: { createdAt: 'desc' },
      include: { product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } } },
    })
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
        authorName: maskName(review.authorName),
        product: {
          name: review.product.name,
          slug: review.product.slug,
          image: review.product.images[0]?.url ?? null,
        },
      })),
    })
  }),
)

reviewsRouter.get(
  '/eligible',
  requireAuth,
  asyncHandler(async (req, res) => {
    const items = await prisma.orderItem.findMany({
      where: {
        order: {
          userId: req.auth!.user.id,
          paymentStatus: 'PAID',
          status: { in: ['PAID', 'PROCESSING', 'AWAITING_MANUAL_FULFILMENT', 'FULFILLED', 'COMPLETED'] },
        },
        review: null,
        productId: { not: null },
      },
      include: {
        product: { include: { images: { orderBy: { position: 'asc' }, take: 1 } } },
        order: { select: { orderNumber: true, createdAt: true } },
      },
      orderBy: { order: { createdAt: 'desc' } },
      take: 20,
    })
    res.json({
      items: items.map((item) => ({
        orderItemId: item.id,
        orderNumber: item.order.orderNumber,
        productId: item.productId,
        name: item.nameSnapshot,
        image: item.imageSnapshot ?? item.product?.images[0]?.url ?? null,
        purchasedAt: item.order.createdAt,
      })),
    })
  }),
)
