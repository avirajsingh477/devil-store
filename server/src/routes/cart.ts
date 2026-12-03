import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../db.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { parseBody, parseParams } from '../http/validate.js'
import { cartItemSchema, cartQuantitySchema, couponCodeSchema } from '../validation.js'
import { checkCoupon, getOrCreateCart, quoteCart } from '../lib/cart.js'
import { productInclude, stockOf } from '../lib/catalog.js'
import { noStore } from '../http/security.js'

const idParams = z.object({ id: z.string().min(3).max(40) })

export const cartRouter = Router()

cartRouter.use(noStore)

async function respondWithCart(req: Parameters<typeof getOrCreateCart>[0], res: Parameters<typeof getOrCreateCart>[1]) {
  const cart = await getOrCreateCart(req, res)
  const refreshed = await prisma.cart.findUniqueOrThrow({
    where: { id: cart.id },
    include: {
      items: {
        include: { product: { include: productInclude }, variant: true },
        orderBy: { createdAt: 'asc' },
      },
    },
  })
  return res.json({ cart: await quoteCart(refreshed) })
}

cartRouter.get(
  '/',
  asyncHandler(async (req, res) => {
    await respondWithCart(req, res)
  }),
)

cartRouter.post(
  '/items',
  asyncHandler(async (req, res) => {
    const data = parseBody(cartItemSchema, req)
    const cart = await getOrCreateCart(req, res)
    const product = await prisma.product.findFirst({
      where: { id: data.productId, status: 'PUBLISHED' },
      include: productInclude,
    })
    if (!product) throw ApiError.notFound('That product is not available.')

    let variant = null
    if (data.variantId) {
      variant = product.variants.find((candidate) => candidate.id === data.variantId && candidate.isActive) ?? null
      if (!variant) throw ApiError.badRequest('Choose an available option for this product.')
    }

    const stock = stockOf(product, variant?.stockQty ?? null)
    const available = variant ? variant.stockQty : stock.available
    if (available <= 0) throw new ApiError(409, 'This product is out of stock.', 'out_of_stock')

    const existing = await prisma.cartItem.findFirst({
      where: { cartId: cart.id, productId: product.id, variantId: variant?.id ?? null },
    })
    const requested = (existing?.quantity ?? 0) + data.quantity
    if (requested > available) {
      throw new ApiError(409, `Only ${available} available for this option.`, 'insufficient_stock')
    }
    if (requested > 10) throw new ApiError(409, 'Maximum 10 units per product.', 'quantity_limit')

    if (existing) {
      await prisma.cartItem.update({ where: { id: existing.id }, data: { quantity: requested } })
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: cart.id,
          productId: product.id,
          variantId: variant?.id ?? null,
          quantity: data.quantity,
        },
      })
    }
    await prisma.cart.update({ where: { id: cart.id }, data: { updatedAt: new Date() } })
    await respondWithCart(req, res)
  }),
)

cartRouter.patch(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const data = parseBody(cartQuantitySchema, req)
    const cart = await getOrCreateCart(req, res)
    const item = await prisma.cartItem.findFirst({
      where: { id, cartId: cart.id },
      include: { product: { include: productInclude }, variant: true },
    })
    if (!item) throw ApiError.notFound('That item is not in your cart.')
    const available = item.variant ? item.variant.stockQty : stockOf(item.product).available
    if (data.quantity > available) {
      throw new ApiError(409, `Only ${available} available for this option.`, 'insufficient_stock')
    }
    await prisma.cartItem.update({ where: { id: item.id }, data: { quantity: data.quantity } })
    await respondWithCart(req, res)
  }),
)

cartRouter.delete(
  '/items/:id',
  asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req, res)
    const deleted = await prisma.cartItem.deleteMany({ where: { id: String(req.params.id), cartId: cart.id } })
    if (deleted.count === 0) throw ApiError.notFound('That item is not in your cart.')
    await respondWithCart(req, res)
  }),
)

cartRouter.delete(
  '/',
  asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req, res)
    await prisma.cartItem.deleteMany({ where: { cartId: cart.id } })
    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } })
    await respondWithCart(req, res)
  }),
)

cartRouter.post(
  '/coupon',
  asyncHandler(async (req, res) => {
    const { code } = parseBody(couponCodeSchema, req)
    const cart = await getOrCreateCart(req, res)
    const refreshed = await prisma.cart.findUniqueOrThrow({
      where: { id: cart.id },
      include: { items: { include: { product: { include: productInclude }, variant: true } } },
    })
    const subtotal = refreshed.items.reduce((sum, item) => sum + (item.variant?.priceCents ?? item.product.priceCents) * item.quantity, 0)
    const check = await checkCoupon(code, subtotal)
    if (!check || !check.valid) {
      throw new ApiError(400, check?.message ?? 'Enter a valid coupon code.', 'invalid_coupon')
    }
    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: check.code } })
    await respondWithCart(req, res)
  }),
)

cartRouter.delete(
  '/coupon',
  asyncHandler(async (req, res) => {
    const cart = await getOrCreateCart(req, res)
    await prisma.cart.update({ where: { id: cart.id }, data: { couponCode: null } })
    await respondWithCart(req, res)
  }),
)
