import type { Request, Response } from 'express'
import type { Prisma } from '@prisma/client'
import { prisma } from '../db.js'
import { CART_COOKIE, baseCookieOptions } from '../middleware/auth.js'
import { randomToken } from './crypto.js'
import { couponDiscount } from './money.js'
import { productInclude, stockOf } from './catalog.js'

export const cartInclude = {
  items: {
    include: {
      product: { include: productInclude },
      variant: true,
    },
    orderBy: { createdAt: 'asc' },
  },
} satisfies Prisma.CartInclude

export type CartWithItems = Prisma.CartGetPayload<{ include: typeof cartInclude }>

const GUEST_CART_TTL_MS = 60 * 24 * 60 * 60 * 1000
const MAX_UNITS = 10

export async function loadGuestCart(req: Request): Promise<CartWithItems | null> {
  const token = req.cookies?.[CART_COOKIE]
  if (!token || typeof token !== 'string') return null
  return prisma.cart.findUnique({ where: { guestToken: token }, include: cartInclude })
}

export async function getOrCreateCart(req: Request, res: Response): Promise<CartWithItems> {
  if (req.auth) {
    const existing = await prisma.cart.findFirst({
      where: { userId: req.auth.user.id },
      include: cartInclude,
      orderBy: { updatedAt: 'desc' },
    })
    if (existing) return existing
    return prisma.cart.create({ data: { userId: req.auth.user.id }, include: cartInclude })
  }

  const token = req.cookies?.[CART_COOKIE]
  if (token && typeof token === 'string') {
    const existing = await prisma.cart.findUnique({ where: { guestToken: token }, include: cartInclude })
    if (existing) return existing
  }
  const guestToken = randomToken(24)
  const cart = await prisma.cart.create({ data: { guestToken }, include: cartInclude })
  res.cookie(CART_COOKIE, guestToken, { ...baseCookieOptions, maxAge: GUEST_CART_TTL_MS, sameSite: 'lax' })
  // Requests read cookies once, and handlers call this again further down (for
  // example when re-reading the cart to respond). Track the new token on the
  // request so the second call reuses this cart instead of creating another.
  req.cookies = { ...(req.cookies ?? {}), [CART_COOKIE]: guestToken }
  return cart
}

/** Called right after sign-in / sign-up so a guest cart survives authentication. */
export async function mergeGuestCart(req: Request, res: Response, userId: string): Promise<void> {
  const token = req.cookies?.[CART_COOKIE]
  if (!token || typeof token !== 'string') return
  const guestCart = await prisma.cart.findUnique({ where: { guestToken: token }, include: { items: true } })
  if (!guestCart) {
    res.clearCookie(CART_COOKIE, baseCookieOptions)
    return
  }
  const userCart =
    (await prisma.cart.findFirst({ where: { userId }, include: { items: true } })) ??
    (await prisma.cart.create({ data: { userId }, include: { items: true } }))

  for (const item of guestCart.items) {
    const existing = userCart.items.find(
      (candidate) => candidate.productId === item.productId && candidate.variantId === item.variantId,
    )
    if (existing) {
      await prisma.cartItem.update({
        where: { id: existing.id },
        data: { quantity: Math.min(existing.quantity + item.quantity, MAX_UNITS) },
      })
    } else {
      await prisma.cartItem.create({
        data: {
          cartId: userCart.id,
          productId: item.productId,
          variantId: item.variantId,
          quantity: item.quantity,
        },
      })
    }
  }
  if (guestCart.couponCode && !userCart.couponCode) {
    await prisma.cart.update({ where: { id: userCart.id }, data: { couponCode: guestCart.couponCode } })
  }
  await prisma.cart.delete({ where: { id: guestCart.id } })
  res.clearCookie(CART_COOKIE, baseCookieOptions)
}

export type CouponCheck = {
  code: string
  valid: boolean
  discountCents: number
  message: string | null
  description?: string | null
}

export async function checkCoupon(codeRaw: string | null | undefined, subtotalCents: number, opts?: { userId?: string | null; orderItemProductIds?: string[]; firstOrder?: boolean }): Promise<CouponCheck | null> {
  const code = codeRaw?.trim().toUpperCase()
  if (!code) return null
  const coupon = await prisma.coupon.findUnique({
    where: { code },
    include: {
      allowedProducts: { select: { productId: true } },
      allowedCategories: { select: { categoryId: true } },
    },
  })
  if (!coupon || !coupon.isActive) {
    return { code, valid: false, discountCents: 0, message: 'This coupon code is not valid.' }
  }
  if (coupon.startsAt && coupon.startsAt.getTime() > Date.now()) {
    return { code, valid: false, discountCents: 0, message: 'This coupon is not active yet.' }
  }
  if (coupon.expiresAt && coupon.expiresAt.getTime() < Date.now()) {
    return { code, valid: false, discountCents: 0, message: 'This coupon has expired.' }
  }
  if (coupon.maxUses !== null && coupon.usedCount >= coupon.maxUses) {
    return { code, valid: false, discountCents: 0, message: 'This coupon has reached its usage limit.' }
  }
  // Per-customer usage limit
  if (coupon.perCustomerLimit !== null && opts?.userId) {
    const userUsageCount = await prisma.couponUsage.count({
      where: { couponId: coupon.id, userId: opts.userId },
    })
    if (userUsageCount >= coupon.perCustomerLimit) {
      return { code, valid: false, discountCents: 0, message: 'You have already used this coupon.' }
    }
  }
  // First-order-only restriction
  if (coupon.firstOrderOnly && opts?.userId) {
    const previousOrders = await prisma.order.count({
      where: { userId: opts.userId, status: { in: ['PAID', 'FULFILLED', 'PROCESSING'] } },
    })
    if (previousOrders > 0) {
      return { code, valid: false, discountCents: 0, message: 'This coupon is only valid for your first order.' }
    }
  }
  if (subtotalCents < coupon.minSubtotalCents) {
    return {
      code,
      valid: false,
      discountCents: 0,
      message: `Spend at least $${(coupon.minSubtotalCents / 100).toFixed(2)} to use this code.`,
      description: coupon.description,
    }
  }
  // Product/category restrictions
  const allowedProductIds = coupon.allowedProducts.map((p) => p.productId)
  const allowedCategoryIds = coupon.allowedCategories.map((c) => c.categoryId)
  if (allowedProductIds.length > 0 || allowedCategoryIds.length > 0) {
    const cartProductIds = opts?.orderItemProductIds ?? []
    // If restrictions exist, at least one cart item must match
    let hasMatch = false
    if (cartProductIds.length > 0) {
      // Need to look up categories for these products
      const products = await prisma.product.findMany({
        where: { id: { in: cartProductIds } },
        select: { id: true, categoryId: true },
      })
      for (const product of products) {
        if (allowedProductIds.includes(product.id) || allowedCategoryIds.includes(product.categoryId)) {
          hasMatch = true
          break
        }
      }
    }
    if (!hasMatch) {
      return { code, valid: false, discountCents: 0, message: 'This coupon does not apply to the items in your cart.' }
    }
  }
  const discount = couponDiscount(
    { type: coupon.type, value: coupon.value, minSubtotalCents: coupon.minSubtotalCents },
    subtotalCents,
  )
  return {
    code,
    valid: true,
    discountCents: discount,
    message: null,
    description: coupon.description,
  }
}

export type CartLine = {
  id: string
  productId: string
  slug: string
  name: string
  image: string | null
  variantId: string | null
  variantLabel: string | null
  quantity: number
  unitPriceCents: number
  compareAtCents: number | null
  totalCents: number
  maxQuantity: number
  inStock: boolean
  stockLevel: 'in_stock' | 'low_stock' | 'out_of_stock'
  deliveryType: string
  issue: string | null
}

export type CartQuote = {
  id: string
  items: CartLine[]
  subtotalCents: number
  discountCents: number
  totalCents: number
  currency: string
  coupon: CouponCheck | null
  itemCount: number
  hasIssues: boolean
}

export async function quoteCart(cart: CartWithItems): Promise<CartQuote> {
  const lines: CartLine[] = []
  let subtotal = 0
  let hasIssues = false

  for (const item of cart.items) {
    const product = item.product
    const variant = item.variant
    const variantStock = variant ? variant.stockQty : null
    const stock = stockOf(product, variantStock)
    const unitPrice = variant?.priceCents ?? product.priceCents
    const available = variant ? (variant.stockQty > 0 ? variant.stockQty : 0) : stock.available
    const maxQuantity = Math.max(0, Math.min(MAX_UNITS, available))
    const published = product.status === 'PUBLISHED'
    let issue: string | null = null
    if (!published) issue = 'This product is no longer available.'
    else if (available <= 0) issue = 'Out of stock.'
    else if (item.quantity > available) issue = `Only ${available} left in stock.`
    if (issue) hasIssues = true

    const lineTotal = unitPrice * item.quantity
    subtotal += lineTotal

    lines.push({
      id: item.id,
      productId: product.id,
      slug: product.slug,
      name: product.name,
      image: product.images[0]?.url ?? null,
      variantId: variant?.id ?? null,
      variantLabel: variant ? `${variant.name}: ${variant.value}` : null,
      quantity: item.quantity,
      unitPriceCents: unitPrice,
      compareAtCents: product.compareAtCents,
      totalCents: lineTotal,
      maxQuantity,
      inStock: published && available > 0,
      stockLevel: stock.level,
      deliveryType: product.deliveryType,
      issue,
    })
  }

  const coupon = await checkCoupon(cart.couponCode, subtotal, {
    userId: cart.userId ?? null,
    orderItemProductIds: cart.items.map((item) => item.productId),
  })
  const discount = coupon?.valid ? coupon.discountCents : 0

  return {
    id: cart.id,
    items: lines,
    subtotalCents: subtotal,
    discountCents: discount,
    totalCents: Math.max(0, subtotal - discount),
    currency: lines[0] ? cart.items[0]?.product.currency ?? 'INR' : 'INR',
    coupon,
    itemCount: lines.reduce((sum, line) => sum + line.quantity, 0),
    hasIssues,
  }
}

export { MAX_UNITS }
