import { Router } from 'express'
import path from 'node:path'
import { existsSync } from 'node:fs'
import { prisma } from '../db.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { canViewOrder } from '../lib/orders.js'
import { privateUploadDir } from '../lib/storage.js'
import { ORDER_ACCESS_COOKIE } from '../middleware/auth.js'

export const downloadsRouter = Router()

/**
 * Private delivery attachments. Only the purchasing customer (or an admin) can
 * download the file — the filesystem path is never exposed to the browser.
 */
downloadsRouter.get(
  '/:fulfilmentId/file',
  asyncHandler(async (req, res) => {
    const fulfilment = await prisma.fulfilment.findUnique({
      where: { id: String(req.params.fulfilmentId) },
      include: { orderItem: { include: { order: { select: { userId: true, guestToken: true } } } } },
    })
    if (!fulfilment || !fulfilment.filePath) throw ApiError.notFound('File not found')

    const guestToken = req.cookies?.[ORDER_ACCESS_COOKIE] as string | undefined
    const allowed = canViewOrder(fulfilment.orderItem.order, {
      userId: req.auth?.user.id,
      isAdmin: req.auth?.user.isAdmin ?? false,
      guestToken: guestToken ?? null,
    })
    if (!allowed) throw ApiError.notFound('File not found')

    // Enforce download expiration
    if (fulfilment.downloadExpiresAt && new Date() > fulfilment.downloadExpiresAt) {
      throw ApiError.notFound('Download link has expired')
    }
    // Enforce download limit
    if (fulfilment.downloadLimit !== null && fulfilment.downloadCount >= fulfilment.downloadLimit) {
      throw ApiError.notFound('Download limit reached')
    }

    const absolute = path.resolve(privateUploadDir, path.basename(fulfilment.filePath))
    if (!absolute.startsWith(privateUploadDir) || !existsSync(absolute)) {
      throw ApiError.notFound('File not found')
    }
    // Increment download count
    await prisma.fulfilment.update({
      where: { id: fulfilment.id },
      data: { downloadCount: { increment: 1 } },
    })
    res.setHeader('Cache-Control', 'private, no-store')
    res.setHeader('X-Content-Type-Options', 'nosniff')
    res.download(absolute, fulfilment.fileName ?? path.basename(absolute))
  }),
)
