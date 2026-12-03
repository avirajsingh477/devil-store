import { Router } from 'express'
import type { Prisma } from '@prisma/client'
import { prisma } from '../db.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { productInclude, publicProduct, publicProductDetail } from '../lib/catalog.js'
import { getSettings } from '../lib/settings.js'
import { maskEmail, maskName } from '../lib/orders.js'
import { countMap } from '../lib/group.js'

export const catalogRouter = Router()

const SORTS: Record<string, Prisma.ProductOrderByWithRelationInput[]> = {
  newest: [{ publishedAt: 'desc' }, { createdAt: 'desc' }],
  'price-asc': [{ priceCents: 'asc' }],
  'price-desc': [{ priceCents: 'desc' }],
  'best-selling': [{ salesCount: 'desc' }, { createdAt: 'desc' }],
  rating: [{ ratingAvg: 'desc' }, { ratingCount: 'desc' }],
  name: [{ name: 'asc' }],
}

function publicSettings(settings: Awaited<ReturnType<typeof getSettings>>) {
  return {
    storeName: settings.storeName,
    tagline: settings.tagline,
    logoUrl: settings.logoUrl,
    faviconUrl: settings.faviconUrl,
    announcement: settings.announcement,
    announcementEnabled: settings.announcementEnabled,
    announcementLink: settings.announcementLink,
    supportEmail: settings.supportEmail,
    footerNote: settings.footerNote,
    currency: settings.currency,
    currencySymbol: settings.currencySymbol,
    socials: settings.socials ?? {},
    policies: settings.policies ?? {},
    guestCheckout: settings.guestCheckout,
    maintenanceMode: settings.maintenanceMode,
    homepage: settings.homepage ?? {},
  }
}

catalogRouter.get(
  '/settings',
  asyncHandler(async (_req, res) => {
    res.json({ settings: publicSettings(await getSettings()) })
  }),
)

catalogRouter.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      where: { isActive: true },
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: {
        _count: { select: { products: { where: { status: 'PUBLISHED' } } } },
        products: {
          where: { status: 'PUBLISHED' },
          orderBy: [{ isFeatured: 'desc' }, { createdAt: 'desc' }],
          take: 1,
          include: { images: { orderBy: { position: 'asc' }, take: 1 } },
        },
      },
    })
    res.json({
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        imageUrl: category.imageUrl ?? category.products[0]?.images[0]?.url ?? null,
        productCount: category._count.products,
      })),
    })
  }),
)

catalogRouter.get(
  '/products',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const perPage = Math.min(48, Math.max(1, Number.parseInt(String(req.query.perPage ?? '12'), 10) || 12))
    const search = String(req.query.search ?? '').trim().slice(0, 100)
    const category = String(req.query.category ?? '').trim().slice(0, 80)
    const sortKey = String(req.query.sort ?? 'newest')
    const type = String(req.query.type ?? '').trim()
    const availability = String(req.query.availability ?? '')
    const featured = String(req.query.featured ?? '') === 'true'
    const minPrice = Number.parseInt(String(req.query.minPrice ?? ''), 10)
    const maxPrice = Number.parseInt(String(req.query.maxPrice ?? ''), 10)

    const and: Prisma.ProductWhereInput[] = [{ status: 'PUBLISHED' }]
    if (category) and.push({ category: { slug: category, isActive: true } })
    if (search) {
      and.push({
        OR: [
          { name: { contains: search, mode: 'insensitive' } },
          { shortDescription: { contains: search, mode: 'insensitive' } },
          { category: { name: { contains: search, mode: 'insensitive' } } },
        ],
      })
    }
    if (!Number.isNaN(minPrice) || !Number.isNaN(maxPrice)) {
      and.push({
        priceCents: {
          ...(!Number.isNaN(minPrice) ? { gte: minPrice * 100 } : {}),
          ...(!Number.isNaN(maxPrice) ? { lte: maxPrice * 100 } : {}),
        },
      })
    }
    if (availability === 'in_stock') {
      and.push({
        OR: [
          { stockUnlimited: true },
          { usesInventory: false, stockQty: { gt: 0 } },
          { usesInventory: true, inventoryCount: { gt: 0 } },
        ],
      })
    }
    if (availability === 'out_of_stock') {
      and.push({
        stockUnlimited: false,
        OR: [
          { usesInventory: false, stockQty: { lte: 0 } },
          { usesInventory: true, inventoryCount: { lte: 0 } },
        ],
      })
    }
    if (featured) and.push({ isFeatured: true })
    if (type) and.push({ productType: type as Prisma.ProductWhereInput['productType'] })

    const where: Prisma.ProductWhereInput = { AND: and }
    const orderBy = SORTS[sortKey] ?? SORTS.newest!

    const [total, products] = await prisma.$transaction([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy,
        skip: (page - 1) * perPage,
        take: perPage,
      }),
    ])

    res.json({
      items: products.map(publicProduct),
      pagination: { page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) },
    })
  }),
)

catalogRouter.get(
  '/products/:slug',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findFirst({
      where: { slug: req.params.slug, status: 'PUBLISHED' },
      include: { ...productInclude, faqs: { where: { isPublished: true }, orderBy: { position: 'asc' } } },
    })
    if (!product) throw ApiError.notFound('That product is not available.')

    const related = await prisma.product.findMany({
      where: { status: 'PUBLISHED', categoryId: product.categoryId, id: { not: product.id } },
      include: productInclude,
      orderBy: [{ isFeatured: 'desc' }, { salesCount: 'desc' }],
      take: 4,
    })

    const reviews = await prisma.review.findMany({
      where: { productId: product.id, status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      take: 6,
      select: { id: true, rating: true, title: true, body: true, authorName: true, isVerified: true, isDemo: true, createdAt: true },
    })

    const ratingRows = await prisma.review.groupBy({
      by: ['rating'],
      where: { productId: product.id, status: 'APPROVED' },
      _count: { _all: true },
    })

    res.json({
      product: publicProductDetail(product),
      related: related.map(publicProduct),
      reviews: reviews.map((review) => ({
        ...review,
        authorName: maskName(review.authorName),
        authorEmail: undefined,
      })),
      reviewSummary: buildReviewSummary(ratingRows, product.ratingCount, product.ratingAvg),
    })
  }),
)

function buildReviewSummary(rows: readonly unknown[], count: number, average: number) {
  const totals = countMap(rows)
  const distribution = [5, 4, 3, 2, 1].map((rating) => ({ rating, count: totals[String(rating)] ?? 0 }))
  return { count, average: Number(average.toFixed(2)), distribution }
}

catalogRouter.get(
  '/products/:slug/reviews',
  asyncHandler(async (req, res) => {
    const product = await prisma.product.findFirst({ where: { slug: req.params.slug }, select: { id: true } })
    if (!product) throw ApiError.notFound('Product not found')
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const perPage = Math.min(20, Math.max(1, Number.parseInt(String(req.query.perPage ?? '5'), 10) || 5))
    const [total, reviews] = await prisma.$transaction([
      prisma.review.count({ where: { productId: product.id, status: 'APPROVED' } }),
      prisma.review.findMany({
        where: { productId: product.id, status: 'APPROVED' },
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
        select: {
          id: true,
          rating: true,
          title: true,
          body: true,
          authorName: true,
          isVerified: true,
          isDemo: true,
          createdAt: true,
        },
      }),
    ])
    res.json({
      reviews: reviews.map((review) => ({ ...review, authorName: maskName(review.authorName) })),
      pagination: { page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) },
    })
  }),
)

catalogRouter.get(
  '/faqs',
  asyncHandler(async (req, res) => {
    const productSlug = String(req.query.product ?? '').trim()
    const faqs = await prisma.fAQ.findMany({
      where: {
        isPublished: true,
        ...(productSlug ? { product: { slug: productSlug } } : { productId: null }),
      },
      orderBy: { position: 'asc' },
      select: { id: true, question: true, answer: true },
    })
    res.json({ faqs })
  }),
)

catalogRouter.get(
  '/home',
  asyncHandler(async (_req, res) => {
    const settings = await getSettings()
    const homepage = (settings.homepage ?? {}) as Record<string, unknown>
    const featuredSlug = typeof homepage.featuredProductSlug === 'string' ? homepage.featuredProductSlug : ''

    const [categories, bestSellers, newArrivals, featured, reviews, faqs, productCount, reviewStats] =
      await Promise.all([
        prisma.category.findMany({
          where: { isActive: true },
          orderBy: [{ position: 'asc' }],
          include: { _count: { select: { products: { where: { status: 'PUBLISHED' } } } } },
        }),
        prisma.product.findMany({
          where: { status: 'PUBLISHED' },
          include: productInclude,
          orderBy: [{ salesCount: 'desc' }, { publishedAt: 'desc' }],
          take: 8,
        }),
        prisma.product.findMany({
          where: { status: 'PUBLISHED' },
          include: productInclude,
          orderBy: { publishedAt: 'desc' },
          take: 8,
        }),
        prisma.product.findFirst({
          where: { slug: featuredSlug, status: 'PUBLISHED' },
          include: { ...productInclude, faqs: { where: { isPublished: true }, orderBy: { position: 'asc' }, take: 4 } },
        }),
        prisma.review.findMany({
          where: { status: 'APPROVED' },
          orderBy: { createdAt: 'desc' },
          take: 6,
          include: { product: { select: { name: true, slug: true } } },
        }),
        prisma.fAQ.findMany({
          where: { isPublished: true, productId: null },
          orderBy: { position: 'asc' },
          take: 6,
          select: { id: true, question: true, answer: true },
        }),
        prisma.product.count({ where: { status: 'PUBLISHED' } }),
        prisma.review.aggregate({ where: { status: 'APPROVED' }, _avg: { rating: true }, _count: { _all: true } }),
      ])

    res.json({
      settings: publicSettings(settings),
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        productCount: category._count.products,
      })),
      bestSellers: bestSellers.map(publicProduct),
      newArrivals: newArrivals.map(publicProduct),
      featured: featured ? publicProductDetail(featured) : null,
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        body: review.body,
        authorName: maskName(review.authorName),
        isVerified: review.isVerified,
        isDemo: review.isDemo,
        createdAt: review.createdAt,
        product: review.product,
      })),
      faqs,
      stats: {
        productCount,
        reviewCount: reviewStats._count._all,
        averageRating: Number((reviewStats._avg.rating ?? 0).toFixed(1)),
      },
    })
  }),
)

catalogRouter.get(
  '/reviews/recent',
  asyncHandler(async (_req, res) => {
    const reviews = await prisma.review.findMany({
      where: { status: 'APPROVED' },
      orderBy: { createdAt: 'desc' },
      take: 9,
      include: { product: { select: { name: true, slug: true } } },
    })
    res.json({
      reviews: reviews.map((review) => ({
        id: review.id,
        rating: review.rating,
        title: review.title,
        body: review.body,
        authorName: maskName(review.authorName),
        authorEmail: maskEmail('hidden@example.com'),
        isDemo: review.isDemo,
        createdAt: review.createdAt,
        product: review.product,
      })),
    })
  }),
)
