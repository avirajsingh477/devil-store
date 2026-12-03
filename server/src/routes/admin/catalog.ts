import { Router } from 'express'
import type { Prisma } from '@prisma/client'
import { z } from 'zod'
import { prisma } from '../../db.js'
import { asyncHandler, ApiError } from '../../http/errors.js'
import { parseBody, parseParams } from '../../http/validate.js'
import {
  categoryInputSchema,
  inventoryImportSchema,
  productInputSchema,
} from '../../validation.js'
import { adminProduct, productInclude } from '../../lib/catalog.js'
import { encryptSecret, decryptSecret } from '../../lib/crypto.js'
import { slugify, uniqueSlug } from '../../lib/identifiers.js'
import { audit } from '../../lib/audit.js'
import { syncInventoryCounts } from '../../lib/inventory.js'
import { countMap } from '../../lib/group.js'

export const adminCatalogRouter = Router()

const idParams = z.object({ id: z.string().min(5).max(40) })

// ── Products ──────────────────────────────────────────────────

adminCatalogRouter.get(
  '/products',
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const perPage = Math.min(50, Math.max(1, Number.parseInt(String(req.query.perPage ?? '20'), 10) || 20))
    const search = String(req.query.search ?? '').trim()
    const status = String(req.query.status ?? '').trim()
    const categoryId = String(req.query.category ?? '').trim()

    const where: Prisma.ProductWhereInput = {}
    if (search) {
      where.OR = [
        { name: { contains: search, mode: 'insensitive' } },
        { sku: { contains: search, mode: 'insensitive' } },
        { slug: { contains: search, mode: 'insensitive' } },
      ]
    }
    if (status) where.status = status as Prisma.ProductWhereInput['status']
    if (categoryId) where.categoryId = categoryId

    const [total, products] = await prisma.$transaction([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: productInclude,
        orderBy: { updatedAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
    ])

    res.json({
      products: products.map(adminProduct),
      pagination: { page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) },
    })
  }),
)

adminCatalogRouter.get(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const product = await prisma.product.findUnique({
      where: { id },
      include: { ...productInclude, faqs: { orderBy: { position: 'asc' } } },
    })
    if (!product) throw ApiError.notFound('Product not found')
    res.json({
      product: {
        ...adminProduct(product),
        images: product.images.map((image) => ({ id: image.id, url: image.url, alt: image.alt })),
        faqs: product.faqs.map((faq) => ({ id: faq.id, question: faq.question, answer: faq.answer })),
        variants: product.variants.map((variant) => ({
          id: variant.id,
          name: variant.name,
          value: variant.value,
          priceCents: variant.priceCents,
          stockQty: variant.stockQty,
          sku: variant.sku,
          isActive: variant.isActive,
        })),
      },
    })
  }),
)

async function writeProduct(id: string | null, body: z.infer<typeof productInputSchema>, actor: { id: string; email: string }) {
  const category = await prisma.category.findUnique({ where: { id: body.categoryId } })
  if (!category) throw ApiError.badRequest('Choose a valid category.')

  const existing = id ? await prisma.product.findUnique({ where: { id } }) : null
  if (id && !existing) throw ApiError.notFound('Product not found')
  const slug = await uniqueSlug(body.slug || body.name, id ?? undefined)

  const data = {
    name: body.name,
    slug,
    categoryId: body.categoryId,
    shortDescription: body.shortDescription,
    description: body.description,
    features: body.features,
    specs: body.specs,
    priceCents: body.price,
    compareAtCents: body.compareAtPrice,
    sku: body.sku || null,
    stockQty: body.stockQty,
    stockUnlimited: body.stockUnlimited,
    lowStockAt: body.lowStockAt,
    productType: body.productType,
    deliveryType: body.deliveryType,
    status: body.status,
    isFeatured: body.isFeatured,
    seoTitle: body.seoTitle || null,
    seoDescription: body.seoDescription || null,
    publishedAt: body.status === 'PUBLISHED' ? existing?.publishedAt ?? new Date() : existing?.publishedAt ?? null,
  }

  const product = await prisma.$transaction(async (tx) => {
    const saved = id
      ? await tx.product.update({ where: { id }, data })
      : await tx.product.create({ data })

    await tx.productImage.deleteMany({ where: { productId: saved.id } })
    if (body.images.length > 0) {
      await tx.productImage.createMany({
        data: body.images.map((image, index) => ({
          productId: saved.id,
          url: image.url,
          alt: image.alt || saved.name,
          position: index,
        })),
      })
    }

    await tx.fAQ.deleteMany({ where: { productId: saved.id } })
    if (body.faqs.length > 0) {
      await tx.fAQ.createMany({
        data: body.faqs.map((faq, index) => ({
          productId: saved.id,
          question: faq.question,
          answer: faq.answer,
          position: index,
          isPublished: true,
        })),
      })
    }

    const keepIds: string[] = []
    for (const [index, variant] of body.variants.entries()) {
      if (variant.id) {
        const updated = await tx.productVariant.update({
          where: { id: variant.id },
          data: {
            name: variant.name,
            value: variant.value,
            priceCents: variant.priceCents ?? null,
            stockQty: variant.stockQty,
            sku: variant.sku || null,
            isActive: variant.isActive,
            position: index,
          },
        })
        keepIds.push(updated.id)
      } else {
        const created = await tx.productVariant.create({
          data: {
            productId: saved.id,
            name: variant.name,
            value: variant.value,
            priceCents: variant.priceCents ?? null,
            stockQty: variant.stockQty,
            sku: variant.sku || null,
            isActive: variant.isActive,
            position: index,
          },
        })
        keepIds.push(created.id)
      }
    }
    await tx.productVariant.deleteMany({ where: { productId: saved.id, id: { notIn: keepIds } } })
    return saved
  })

  await audit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: id ? 'product.updated' : 'product.created',
    entityType: 'Product',
    entityId: product.id,
    metadata: { name: product.name, status: product.status, priceCents: product.priceCents },
  })

  const full = await prisma.product.findUniqueOrThrow({ where: { id: product.id }, include: productInclude })
  return adminProduct(full)
}

adminCatalogRouter.post(
  '/products',
  asyncHandler(async (req, res) => {
    const body = parseBody(productInputSchema, req)
    const product = await writeProduct(null, body, req.auth!.user)
    res.status(201).json({ product })
  }),
)

adminCatalogRouter.patch(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const body = parseBody(productInputSchema, req)
    const product = await writeProduct(id, body, req.auth!.user)
    res.json({ product })
  }),
)

adminCatalogRouter.post(
  '/products/:id/status',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { status } = parseBody(z.object({ status: z.enum(['DRAFT', 'PUBLISHED', 'ARCHIVED']) }), req)
    const existing = await prisma.product.findUnique({ where: { id } })
    if (!existing) throw ApiError.notFound('Product not found')
    const product = await prisma.product.update({
      where: { id },
      data: { status, publishedAt: status === 'PUBLISHED' ? existing.publishedAt ?? new Date() : existing.publishedAt },
    })
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: `product.${status === 'PUBLISHED' ? 'published' : status.toLowerCase()}`,
      entityType: 'Product',
      entityId: product.id,
      metadata: { name: product.name },
    })
    res.json({ product: { id: product.id, status: product.status, publishedAt: product.publishedAt } })
  }),
)

adminCatalogRouter.delete(
  '/products/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const product = await prisma.product.findUnique({ where: { id }, include: { _count: { select: { orderItems: true } } } })
    if (!product) throw ApiError.notFound('Product not found')
    if (product._count.orderItems > 0) {
      throw new ApiError(
        409,
        'This product appears in existing orders. Archive it instead of deleting so order history stays intact.',
        'product_in_use',
      )
    }
    await prisma.product.delete({ where: { id } })
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'product.deleted',
      entityType: 'Product',
      entityId: id,
      metadata: { name: product.name },
    })
    res.json({ ok: true })
  }),
)

// ── Categories ────────────────────────────────────────────────

adminCatalogRouter.get(
  '/categories',
  asyncHandler(async (_req, res) => {
    const categories = await prisma.category.findMany({
      orderBy: [{ position: 'asc' }, { name: 'asc' }],
      include: { _count: { select: { products: true } } },
    })
    res.json({
      categories: categories.map((category) => ({
        id: category.id,
        name: category.name,
        slug: category.slug,
        description: category.description,
        imageUrl: category.imageUrl,
        position: category.position,
        isActive: category.isActive,
        productCount: category._count.products,
      })),
    })
  }),
)

adminCatalogRouter.post(
  '/categories',
  asyncHandler(async (req, res) => {
    const body = parseBody(categoryInputSchema, req)
    const slug = slugify(body.slug || body.name)
    const clash = await prisma.category.findUnique({ where: { slug } })
    if (clash) throw ApiError.conflict('A category with that slug already exists.')
    const category = await prisma.category.create({
      data: {
        name: body.name,
        slug,
        description: body.description || null,
        imageUrl: body.imageUrl || null,
        position: body.position,
        isActive: body.isActive,
      },
    })
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'category.created',
      entityType: 'Category',
      entityId: category.id,
      metadata: { name: category.name },
    })
    res.status(201).json({ category })
  }),
)

adminCatalogRouter.patch(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const body = parseBody(categoryInputSchema, req)
    const slug = slugify(body.slug || body.name)
    const clash = await prisma.category.findFirst({ where: { slug, id: { not: id } } })
    if (clash) throw ApiError.conflict('A category with that slug already exists.')
    const category = await prisma.category.update({
      where: { id },
      data: {
        name: body.name,
        slug,
        description: body.description || null,
        imageUrl: body.imageUrl || null,
        position: body.position,
        isActive: body.isActive,
      },
    })
    res.json({ category })
  }),
)

adminCatalogRouter.delete(
  '/categories/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const count = await prisma.product.count({ where: { categoryId: id } })
    if (count > 0) throw new ApiError(409, 'Move or archive the products in this category first.', 'category_in_use')
    await prisma.category.delete({ where: { id } })
    res.json({ ok: true })
  }),
)

// ── Inventory ─────────────────────────────────────────────────

adminCatalogRouter.get(
  '/inventory',
  asyncHandler(async (req, res) => {
    const productId = String(req.query.productId ?? '').trim()
    const status = String(req.query.status ?? '').trim()
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const perPage = 25
    const where: Prisma.InventoryItemWhereInput = {}
    if (productId) where.productId = productId
    if (status) where.status = status as Prisma.InventoryItemWhereInput['status']

    const [total, items, grouped] = await prisma.$transaction([
      prisma.inventoryItem.count({ where }),
      prisma.inventoryItem.findMany({
        where,
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
        include: {
          product: { select: { id: true, name: true, slug: true } },
          variant: { select: { id: true, name: true, value: true } },
          orderItem: { select: { id: true, order: { select: { orderNumber: true } } } },
        },
      }),
      prisma.inventoryItem.groupBy({ by: ['status'], _count: { _all: true }, orderBy: { status: 'asc' } }),
    ])

    res.json({
      items: items.map((item) => ({
        id: item.id,
        label: item.label,
        status: item.status,
        createdAt: item.createdAt,
        soldAt: item.soldAt,
        product: item.product,
        variant: item.variant,
        orderNumber: item.orderItem?.order.orderNumber ?? null,
        // Never include the encrypted or decrypted value in list responses.
      })),
      summary: countMap(grouped),
      pagination: { page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) },
    })
  }),
)

adminCatalogRouter.post(
  '/inventory/import',
  asyncHandler(async (req, res) => {
    const body = parseBody(inventoryImportSchema, req)
    const product = await prisma.product.findUnique({ where: { id: body.productId } })
    if (!product) throw ApiError.notFound('Product not found')
    if (body.variantId) {
      const variant = await prisma.productVariant.findFirst({ where: { id: body.variantId, productId: product.id } })
      if (!variant) throw ApiError.badRequest('That option does not belong to the product.')
    }

    const cleaned = body.entries
      .map((entry) => entry.trim())
      .filter((entry) => entry.length > 0 && entry.length <= 1000)

    if (cleaned.length === 0) throw ApiError.badRequest('No usable entries found in the import.')
    if (new Set(cleaned).size !== cleaned.length) {
      throw ApiError.badRequest('The import contains duplicate entries. Remove duplicates and try again.')
    }

    await prisma.inventoryItem.createMany({
      data: cleaned.map((entry, index) => ({
        productId: product.id,
        variantId: body.variantId || null,
        label: body.label ? `${body.label} #${index + 1}` : null,
        encryptedValue: encryptSecret(entry),
        status: 'AVAILABLE',
      })),
    })

    await syncInventoryCounts(prisma, product.id)

    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'inventory.imported',
      entityType: 'Product',
      entityId: product.id,
      metadata: { count: cleaned.length, product: product.name },
    })

    res.status(201).json({ imported: cleaned.length })
  }),
)

adminCatalogRouter.get(
  '/inventory/:id/reveal',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const item = await prisma.inventoryItem.findUnique({ where: { id }, include: { product: { select: { name: true } } } })
    if (!item) throw ApiError.notFound('Inventory item not found')
    if (item.status === 'SOLD') {
      throw new ApiError(409, 'Sold credentials are only available through the fulfilled order.', 'inventory_sold')
    }
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'inventory.revealed',
      entityType: 'InventoryItem',
      entityId: item.id,
      metadata: { product: item.product.name },
      ip: req.ip,
    })
    res.json({ id: item.id, label: item.label, value: decryptSecret(item.encryptedValue) })
  }),
)

adminCatalogRouter.patch(
  '/inventory/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const { status } = parseBody(z.object({ status: z.enum(['AVAILABLE', 'DISABLED']) }), req)
    const item = await prisma.inventoryItem.findUnique({ where: { id } })
    if (!item) throw ApiError.notFound('Inventory item not found')
    if (item.status === 'SOLD' || item.status === 'RESERVED') {
      throw ApiError.conflict('Sold or reserved items cannot be changed.')
    }
    const updated = await prisma.inventoryItem.update({ where: { id }, data: { status } })
    await syncInventoryCounts(prisma, item.productId)
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: `inventory.${status.toLowerCase()}`,
      entityType: 'InventoryItem',
      entityId: id,
    })
    res.json({ item: { id: updated.id, status: updated.status } })
  }),
)

adminCatalogRouter.delete(
  '/inventory/:id',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const item = await prisma.inventoryItem.findUnique({ where: { id } })
    if (!item) throw ApiError.notFound('Inventory item not found')
    if (item.status === 'SOLD') throw ApiError.conflict('Sold inventory cannot be deleted.')
    await prisma.inventoryItem.delete({ where: { id } })
    await syncInventoryCounts(prisma, item.productId)
    res.json({ ok: true })
  }),
)

// Revoke a license key (mark as DISABLED, don't return to stock)
adminCatalogRouter.post(
  '/inventory/:id/revoke',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const item = await prisma.inventoryItem.findUnique({ where: { id } })
    if (!item) throw ApiError.notFound('Inventory item not found')
    if (item.status === 'SOLD') {
      throw ApiError.conflict('Sold keys cannot be revoked from here. Use refund flow instead.')
    }
    const updated = await prisma.inventoryItem.update({
      where: { id },
      data: { status: 'DISABLED' },
    })
    await syncInventoryCounts(prisma, item.productId)
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'inventory.revoked',
      entityType: 'InventoryItem',
      entityId: id,
      metadata: { product: item.productId },
    })
    res.json({ id: updated.id, status: updated.status })
  }),
)

// Replace a license key with a new one (revoke old, create new)
adminCatalogRouter.post(
  '/inventory/:id/replace',
  asyncHandler(async (req, res) => {
    const { id } = parseParams(idParams, req)
    const body = parseBody(z.object({ newKey: z.string().min(1).max(1000) }), req)
    const item = await prisma.inventoryItem.findUnique({ where: { id } })
    if (!item) throw ApiError.notFound('Inventory item not found')
    if (item.status === 'SOLD') {
      throw ApiError.conflict('Sold keys cannot be replaced from here. Use refund flow instead.')
    }

    // Revoke old key
    await prisma.inventoryItem.update({
      where: { id },
      data: { status: 'DISABLED' },
    })

    // Create replacement key
    const newKey = await prisma.inventoryItem.create({
      data: {
        productId: item.productId,
        variantId: item.variantId,
        label: item.label,
        encryptedValue: encryptSecret(body.newKey),
        status: 'AVAILABLE',
      },
    })

    await syncInventoryCounts(prisma, item.productId)
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'inventory.replaced',
      entityType: 'InventoryItem',
      entityId: id,
      metadata: { oldKey: id, newKey: newKey.id, product: item.productId },
    })
    res.json({ ok: true, newKeyId: newKey.id })
  }),
)
