import { Router } from 'express'
import { z } from 'zod'
import { prisma } from '../../db.js'
import { asyncHandler } from '../../http/errors.js'
import { parseBody } from '../../http/validate.js'
import { requireAdmin, requireOwner } from '../../middleware/auth.js'
import { audit } from '../../lib/audit.js'
import { FamGatewayError, verifyFamOrder } from '../../payments/famGateway.js'
import { getFamGateway, isFamCheckoutReady, saveFamGateway, toPublicFamConfig } from '../../payments/famConfig.js'

/**
 * Owner-only FAM Gateway configuration, plus the (admin-visible) transaction
 * list. Credentials never leave this router except as a masked hint.
 */
export const adminPaymentsRouter = Router()

const gatewayInput = z.object({
  enabled: z.boolean(),
  environment: z.enum(['TEST', 'PRODUCTION']),
  endpoint: z.string().trim().max(300).optional().or(z.literal('')),
  apiKey: z.string().trim().max(300).optional().or(z.literal('')),
  clearApiKey: z.boolean().optional().default(false),
  inrPerUnit: z.coerce.number().min(0, 'Use a positive rate').max(100000),
  webhookUrl: z.string().trim().max(300).optional().or(z.literal('')),
})

async function configResponse() {
  const config = await getFamGateway()
  return { config: toPublicFamConfig(config), ready: isFamCheckoutReady(config) }
}

adminPaymentsRouter.get(
  '/payments/fam',
  requireOwner,
  asyncHandler(async (_req, res) => {
    res.json(await configResponse())
  }),
)

adminPaymentsRouter.patch(
  '/payments/fam',
  requireOwner,
  asyncHandler(async (req, res) => {
    const body = parseBody(gatewayInput, req)

    const endpoint = body.endpoint?.trim() ?? ''
    if (endpoint) {
      try {
        const url = new URL(endpoint)
        if (url.protocol !== 'https:') throw new Error('https required')
      } catch {
        res.status(400).json({ error: 'The API endpoint must be an https URL.' })
        return
      }
    }
    if (body.webhookUrl?.trim()) {
      try {
        const url = new URL(body.webhookUrl.trim())
        if (url.protocol !== 'https:' && url.protocol !== 'http:') throw new Error('invalid')
      } catch {
        res.status(400).json({ error: 'The webhook URL must be a valid http(s) URL.' })
        return
      }
    }

    const config = await saveFamGateway({
      enabled: body.enabled,
      environment: body.environment,
      endpoint,
      apiKey: body.apiKey || null,
      clearApiKey: body.clearApiKey,
      inrPerUnit: body.inrPerUnit,
      webhookUrl: body.webhookUrl || null,
    })

    // Audit never records the key, only what changed.
    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'fam.settings_updated',
      entityType: 'FamGatewayConfig',
      entityId: 'fam',
      metadata: {
        enabled: config.enabled,
        environment: config.environment,
        endpoint: config.endpoint,
        apiKeyChanged: Boolean(body.apiKey?.trim()),
        apiKeyCleared: Boolean(body.clearApiKey),
        inrPerUnit: config.inrPerUnit,
      },
      ip: req.ip,
    })

    res.json({
      config: toPublicFamConfig(config),
      ready: isFamCheckoutReady(config),
    })
  }),
)

/**
 * Connection test. FAM documents no ping endpoint, so this calls the
 * authoritative verify-order endpoint with a deliberately unknown order id:
 *   · 404 not_found → the key was accepted (the only thing we can prove)
 *   · 401           → the key was rejected
 *   · network error → endpoint unreachable
 * No payment is created and no money moves.
 */
adminPaymentsRouter.post(
  '/payments/fam/test',
  requireOwner,
  asyncHandler(async (req, res) => {
    const body = parseBody(
      z.object({
        apiKey: z.string().trim().max(300).optional().or(z.literal('')),
        endpoint: z.string().trim().max(300).optional().or(z.literal('')),
      }),
      req,
    )

    const saved = await getFamGateway()
    const apiKey = body.apiKey?.trim() || saved.apiKey
    const endpoint = body.endpoint?.trim() || saved.endpoint
    const startedAt = Date.now()

    if (!apiKey) {
      res.status(400).json({ ok: false, message: 'Enter an API key (or save one) before testing the connection.' })
      return
    }

    let ok = false
    let message = ''
    try {
      const result = await verifyFamOrder({ apiKey, endpoint, gatewayOrderId: 'fg_CONNECTIONTEST' })
      // A valid key answering for an unknown order is the healthy outcome.
      ok = result.status === 'PENDING' || result.status === 'EXPIRED' || result.status === 'SUCCESS'
      message = ok
        ? 'Connection successful — FAM Gateway accepted the API key.'
        : `FAM Gateway responded (${result.gatewayStatus}).`
    } catch (error) {
      if (error instanceof FamGatewayError) {
        if (error.code === 'not_found') {
          ok = true
          message = 'Connection successful — FAM Gateway accepted the API key (test order id is unknown, as expected).'
        } else if (error.code === 'unauthorized') {
          message = 'FAM Gateway rejected the API key (401).'
        } else if (error.code === 'network_error') {
          message = 'Could not reach FAM Gateway from this server. Check outbound network access and the endpoint.'
        } else if (error.code === 'invalid_endpoint') {
          message = error.message
        } else {
          message = error.message
        }
      } else {
        message = 'The connection test failed unexpectedly.'
      }
      console.error('[fam] connection test failed', {
        code: error instanceof FamGatewayError ? error.code : 'unknown',
        status: error instanceof FamGatewayError ? error.status : undefined,
      })
    }

    await audit({
      actorId: req.auth!.user.id,
      actorEmail: req.auth!.user.email,
      action: 'fam.connection_tested',
      entityType: 'FamGatewayConfig',
      entityId: 'fam',
      metadata: { ok, endpoint, usedSavedKey: !body.apiKey?.trim() },
      ip: req.ip,
    })

    res.json({ ok, message, latencyMs: Date.now() - startedAt, endpoint })
  }),
)

adminPaymentsRouter.get(
  '/payments/fam/transactions',
  requireAdmin,
  asyncHandler(async (req, res) => {
    const page = Math.max(1, Number.parseInt(String(req.query.page ?? '1'), 10) || 1)
    const perPage = 25

    const [total, rows] = await prisma.$transaction([
      prisma.famTransaction.count(),
      prisma.famTransaction.findMany({
        orderBy: { createdAt: 'desc' },
        skip: (page - 1) * perPage,
        take: perPage,
      }),
    ])

    res.json({
      transactions: rows.map((row) => ({
        id: row.id,
        gatewayOrderId: row.gatewayOrderId,
        transactionId: row.transactionId,
        utr: row.utr,
        orderId: row.orderId,
        orderNumber: row.orderNumber,
        amountCents: row.amountCents,
        currency: row.currency,
        amountInrPaise: row.amountInrPaise,
        status: row.status,
        gatewayStatus: row.gatewayStatus,
        customerRef: row.customerRef,
        createdAt: row.createdAt,
        paidAt: row.paidAt,
      })),
      pagination: { page, perPage, total, pages: Math.max(1, Math.ceil(total / perPage)) },
    })
  }),
)
