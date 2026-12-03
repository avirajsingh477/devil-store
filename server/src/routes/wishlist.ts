import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { parseBody, parseParams } from '../http/validate.js'
import { requireAuth } from '../middleware/auth.js'
import { productInclude, publicProduct } from '../lib/catalog.js'
import { noStore } from '../http/security.js'

export const wishlistRouter = Router()

wishlistRouter.use(requireAuth, noStore)

wishlistRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    const items = await prisma.wishlistItem.findMany({
      where: { userId: req.auth!.user.id },
      orderBy: { createdAt: 'desc' },
      include: { product: { include: productInclude } },
    })
    res.json({ items: items.map((item) => ({ id: item.id, createdAt: item.createdAt, product: publicProduct(item.product) })) })
  }),
)

wishlistRouter.post(
  '/',
  asyncHandler(async (req, res) => {
    const { productId } = parseBody(z.object({ productId: z.string().min(5).max(40) }), req)
    const product = await prisma.product.findFirst({ where: { id: productId, status: 'PUBLISHED' }, select: { id: true } })
    if (!product) throw ApiError.notFound('Product not found')
    const item = await prisma.wishlistItem.upsert({
      where: { userId_productId: { userId: req.auth!.user.id, productId } },
      create: { userId: req.auth!.user.id, productId },
      update: {},
    })
    res.status(201).json({ item: { id: item.id }, saved: true })
  }),
)

wishlistRouter.delete(
  '/:productId',
  asyncHandler(async (req, res) => {
    const { productId } = parseParams(z.object({ productId: z.string().min(5).max(40) }), req)
    await prisma.wishlistItem.deleteMany({ where: { userId: req.auth!.user.id, productId } })
    res.json({ ok: true })
  }),
)
