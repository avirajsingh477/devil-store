import { createHmac, timingSafeEqual } from 'node:crypto'

/**
 * FAM Gateway client.
 *
 * Everything here follows the official FamGateway v2 documentation:
 *   https://famgateway.in/docs.php  ·  https://famgateway.in/openapi.json
 *
 * - Base URL: https://famgateway.in (the only documented server)
 * - Auth: the merchant API key, sent as the `X-Api-Key` header
 * - Create session: POST /api/create-order  → checkout_url for the hosted page
 * - Verify: GET /api/verify-order.php?order_id=… (authoritative, server-side)
 * - Webhooks: `X-FamGateway-Signature` = HMAC-SHA256(raw body, api key)
 *
 * The key is never logged, never placed in a URL and never returned to a client.
 */

export const FAM_DEFAULT_ENDPOINT = 'https://famgateway.in'
export const FAM_DOCS_URL = 'https://famgateway.in/docs.php'
export const FAM_OPENAPI_URL = 'https://famgateway.in/openapi.json'
/** Documented sessions expire after 300 seconds. */
export const FAM_SESSION_TTL_MS = 300_000

const REQUEST_TIMEOUT_MS = 15_000

export class FamGatewayError extends Error {
  readonly status?: number
  readonly code?: string
  readonly gatewayMessage?: string

  constructor(message: string, options: { status?: number; code?: string; gatewayMessage?: string } = {}) {
    super(message)
    this.name = 'FamGatewayError'
    this.status = options.status
    this.code = options.code
    this.gatewayMessage = options.gatewayMessage
  }
}

export type FamOrderSession = {
  gatewayOrderId: string
  checkoutUrl: string
  qrUrl: string | null
  upiIntent: string | null
  payableAmountInr: number
  expiresAt: Date
}

export type FamVerification = {
  status: 'SUCCESS' | 'PENDING' | 'EXPIRED'
  gatewayStatus: string
  transactionId: string | null
  utr: string | null
  amountInr: number | null
  senderName: string | null
  paidAt: string | null
}

type GatewayBody = {
  status?: string
  message?: string
  code?: string
  order_id?: string
  amount?: number | string
  payable_amount?: number | string
  utr?: string
  transaction_id?: string
  sender_name?: string
  payment_time_ist?: string
  paid_at?: string
  data?: {
    order_id?: string
    qr_url?: string
    checkout_url?: string
    upi_intent?: string
    amount?: number | string
    payable_amount?: number | string
    transaction_id?: string
    utr?: string
    sender_name?: string
    payment_time_ist?: string
  }
}

function baseUrl(endpoint: string | undefined): string {
  const raw = (endpoint || FAM_DEFAULT_ENDPOINT).trim().replace(/\/+$/, '')
  let parsed: URL
  try {
    parsed = new URL(raw)
  } catch {
    throw new FamGatewayError('The configured FAM Gateway endpoint is not a valid URL.', { code: 'invalid_endpoint' })
  }
  if (parsed.protocol !== 'https:') {
    throw new FamGatewayError('The FAM Gateway endpoint must use https.', { code: 'invalid_endpoint' })
  }
  const path = parsed.pathname.replace(/\/+$/, '')
  return `${parsed.origin}${path === '' ? '' : path}`
}

function requireKey(apiKey: string | null | undefined): string {
  const key = (apiKey ?? '').trim()
  if (!key) {
    throw new FamGatewayError('FAM Gateway is not configured yet. Add the API key in Settings → Payment gateways.', {
      code: 'not_configured',
    })
  }
  return key
}

async function famFetch(url: string, apiKey: string, init: RequestInit): Promise<{ response: Response; body: GatewayBody | null }> {
  let response: Response
  try {
    const extraHeaders = (init.headers ?? {}) as Record<string, string>
    response = await fetch(url, {
      ...init,
      headers: {
        Accept: 'application/json',
        'X-Api-Key': apiKey,
        ...extraHeaders,
      },
      signal: AbortSignal.timeout(REQUEST_TIMEOUT_MS),
    })
  } catch {
    throw new FamGatewayError('FAM Gateway could not be reached. Check the endpoint and try again.', {
      code: 'network_error',
    })
  }

  const text = await response.text()
  let body: GatewayBody | null = null
  if (text) {
    try {
      body = JSON.parse(text) as GatewayBody
    } catch {
      body = null
    }
  }
  return { response, body }
}

function toAmount(value: number | string | undefined | null): number | null {
  if (value === undefined || value === null || value === '') return null
  const amount = Number(value)
  return Number.isFinite(amount) ? amount : null
}

/**
 * Create a dynamic UPI payment session. The amount is in INR — FAM Gateway
 * settles UPI payments in INR only.
 */
export async function createFamOrder(params: {
  apiKey: string
  endpoint?: string
  amountInr: number
  customerName?: string
  customerEmail?: string
  customerPhone?: string
  redirectUrl: string
  webhookUrl?: string
}): Promise<FamOrderSession> {
  const apiKey = requireKey(params.apiKey)
  const amount = Math.round(params.amountInr * 100) / 100
  if (!Number.isFinite(amount) || amount < 1) {
    throw new FamGatewayError('FAM Gateway requires a payable amount of at least ₹1.', { code: 'invalid_amount' })
  }

  const { response, body } = await famFetch(`${baseUrl(params.endpoint)}/api/create-order`, apiKey, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      amount,
      ...(params.customerName ? { customer_name: params.customerName.slice(0, 120) } : {}),
      ...(params.customerEmail ? { customer_email: params.customerEmail.slice(0, 190) } : {}),
      ...(params.customerPhone ? { customer_phone: params.customerPhone.slice(0, 20) } : {}),
      redirect_url: params.redirectUrl,
      ...(params.webhookUrl ? { webhook_url: params.webhookUrl } : {}),
    }),
  })

  const gatewayMessage = body?.message?.slice(0, 300) ?? null
  if (!response.ok || !body || body.status !== 'success' || !body.data) {
    const friendly =
      response.status === 401
        ? 'FAM Gateway rejected the API key. Check the key in Settings → Payment gateways.'
        : response.status === 429
          ? 'FAM Gateway is rate limiting this merchant. Wait a moment and retry.'
          : gatewayMessage ?? `FAM Gateway returned an unexpected response (${response.status}).`
    throw new FamGatewayError(friendly, {
      status: response.status,
      code: 'create_order_failed',
      gatewayMessage: gatewayMessage ?? undefined,
    })
  }

  const data = body.data
  const gatewayOrderId = typeof data.order_id === 'string' ? data.order_id : ''
  const checkoutUrl = typeof data.checkout_url === 'string' ? data.checkout_url : ''
  if (!gatewayOrderId || !checkoutUrl.startsWith('https://')) {
    throw new FamGatewayError('FAM Gateway did not return a hosted checkout URL.', { code: 'invalid_response' })
  }

  return {
    gatewayOrderId,
    checkoutUrl,
    qrUrl: typeof data.qr_url === 'string' ? data.qr_url : null,
    upiIntent: typeof data.upi_intent === 'string' ? data.upi_intent : null,
    payableAmountInr: toAmount(data.payable_amount) ?? toAmount(data.amount) ?? amount,
    // Session lifetime is documented as exactly five minutes.
    expiresAt: new Date(Date.now() + FAM_SESSION_TTL_MS),
  }
}

/**
 * Authoritative server-to-server verification. Never trust a browser redirect:
 * only this response (or a signed webhook) may mark an order as paid.
 */
export async function verifyFamOrder(params: {
  apiKey: string
  endpoint?: string
  gatewayOrderId: string
}): Promise<FamVerification> {
  const apiKey = requireKey(params.apiKey)
  const url = `${baseUrl(params.endpoint)}/api/verify-order.php?order_id=${encodeURIComponent(params.gatewayOrderId)}`
  const { response, body } = await famFetch(url, apiKey, { method: 'GET' })

  if (response.status === 408) {
    return { status: 'EXPIRED', gatewayStatus: 'expired', transactionId: null, utr: null, amountInr: null, senderName: null, paidAt: null }
  }
  if (response.status === 404) {
    throw new FamGatewayError('FAM Gateway does not recognise this payment session.', {
      status: 404,
      code: 'not_found',
      gatewayMessage: body?.message ?? undefined,
    })
  }
  if (response.status === 401) {
    throw new FamGatewayError('FAM Gateway rejected the API key.', {
      status: 401,
      code: 'unauthorized',
      gatewayMessage: body?.message ?? undefined,
    })
  }
  if (!response.ok || !body) {
    throw new FamGatewayError(body?.message ?? `FAM Gateway returned an unexpected response (${response.status}).`, {
      status: response.status,
      code: 'verify_failed',
      gatewayMessage: body?.message ?? undefined,
    })
  }

  const payload = (body.data ?? body) as {
    transaction_id?: string
    utr?: string
    amount?: number | string
    payable_amount?: number | string
    sender_name?: string
    payment_time_ist?: string
    paid_at?: string
  }
  const gatewayStatus = (body.status ?? 'pending').toLowerCase()
  const status: FamVerification['status'] =
    gatewayStatus === 'success' ? 'SUCCESS' : gatewayStatus === 'expired' ? 'EXPIRED' : 'PENDING'

  return {
    status,
    gatewayStatus,
    transactionId: payload.transaction_id ?? null,
    utr: payload.utr ?? null,
    amountInr: toAmount(payload.payable_amount) ?? toAmount(payload.amount),
    senderName: payload.sender_name ?? null,
    paidAt: payload.payment_time_ist ?? payload.paid_at ?? null,
  }
}

/**
 * Webhook authenticity: HMAC-SHA256 of the raw request body, keyed with the
 * merchant API key, carried in `X-FamGateway-Signature`. Compared in constant
 * time; a missing signature is never accepted.
 */
export function verifyFamSignature(rawBody: Buffer | string, signature: string | undefined, apiKey: string): boolean {
  if (!signature || !apiKey) return false
  const expected = createHmac('sha256', apiKey).update(rawBody).digest('hex')
  const given = signature.trim().toLowerCase()
  if (!/^[0-9a-f]{64}$/.test(given)) return false
  const a = Buffer.from(expected, 'hex')
  const b = Buffer.from(given, 'hex')
  if (a.length !== b.length) return false
  return timingSafeEqual(a, b)
}

/** Show a key without revealing it: `fg_l••••••c3d4`. */
export function maskApiKey(value: string): string {
  const key = value.trim()
  if (!key) return ''
  if (key.length <= 8) return '••••••••'
  return `${key.slice(0, 4)}${'•'.repeat(6)}${key.slice(-4)}`
}
