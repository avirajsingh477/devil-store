import { prisma } from '../db.js'
import { env } from '../env.js'
import { decryptSecret, encryptSecret } from '../lib/crypto.js'
import { FAM_DEFAULT_ENDPOINT, maskApiKey } from './famGateway.js'

/**
 * FAM Gateway configuration.
 *
 * The API key is encrypted with the application key (AES-256-GCM, see
 * lib/crypto.ts) before it touches the database. `getFamPublicConfig()` is the
 * only shape allowed to leave the server: a masked hint, never the key.
 */

export type FamGatewayInternal = {
  enabled: boolean
  environment: 'TEST' | 'PRODUCTION'
  endpoint: string
  apiKey: string | null
  inrPerUnit: number
  webhookUrl: string
  configured: boolean
  updatedAt: Date | null
  updatedById: string | null
}

export type FamGatewayPublic = {
  enabled: boolean
  environment: 'TEST' | 'PRODUCTION'
  endpoint: string
  configured: boolean
  apiKeyHint: string | null
  inrPerUnit: number
  webhookUrl: string
  updatedAt: Date | null
  docsUrl: string
  /** Documented limitation, surfaced in the admin UI. */
  notes: string[]
}

const DEFAULTS = {
  enabled: false,
  environment: 'TEST' as const,
  endpoint: FAM_DEFAULT_ENDPOINT,
  inrPerUnit: 0,
  webhookUrl: '',
  updatedAt: null,
  updatedById: null,
}

export function defaultFamWebhookUrl(): string {
  return `${env.appUrl.replace(/\/$/, '')}/api/payments/fam/webhook`
}

function normaliseEnvironment(value: unknown): 'TEST' | 'PRODUCTION' {
  return String(value ?? '').toUpperCase() === 'PRODUCTION' ? 'PRODUCTION' : 'TEST'
}

export async function getFamGateway(): Promise<FamGatewayInternal> {
  const row = await prisma.famGatewayConfig.findUnique({ where: { id: 'fam' } })
  if (!row) {
    return {
      ...DEFAULTS,
      apiKey: null,
      webhookUrl: defaultFamWebhookUrl(),
      configured: false,
    }
  }

  let apiKey: string | null = null
  if (row.apiKeyEncrypted) {
    try {
      apiKey = decryptSecret(row.apiKeyEncrypted)
    } catch (error) {
      console.error('[fam] stored credentials could not be decrypted; re-enter the API key', {
        reason: error instanceof Error ? error.message : 'unknown',
      })
      apiKey = null
    }
  }

  return {
    enabled: row.enabled,
    environment: normaliseEnvironment(row.environment),
    endpoint: row.endpoint || FAM_DEFAULT_ENDPOINT,
    apiKey,
    inrPerUnit: row.inrPerUnit,
    webhookUrl: row.webhookUrl || defaultFamWebhookUrl(),
    configured: Boolean(apiKey),
    updatedAt: row.updatedAt ?? null,
    updatedById: row.updatedById ?? null,
  }
}

/** Whether FAM can actually be offered at checkout. */
export function isFamCheckoutReady(config: FamGatewayInternal): boolean {
  return config.enabled && config.configured && config.inrPerUnit > 0
}

export function toPublicFamConfig(config: FamGatewayInternal): FamGatewayPublic {
  return {
    enabled: config.enabled,
    environment: config.environment,
    endpoint: config.endpoint,
    configured: config.configured,
    apiKeyHint: config.apiKey ? maskApiKey(config.apiKey) : null,
    inrPerUnit: config.inrPerUnit,
    webhookUrl: config.webhookUrl,
    updatedAt: config.updatedAt,
    docsUrl: 'https://famgateway.in/docs.php',
    notes: [
      'FAM signs every webhook with HMAC-SHA256 using the merchant API key — there is no separate webhook secret.',
      'FAM documents a single production base URL and no sandbox host; “Test” is a label for your own credential set.',
      'FAM settles UPI in INR only, so the store-currency → INR rate below is applied when creating a session.',
    ],
  }
}

export async function saveFamGateway(input: {
  enabled: boolean
  environment: 'TEST' | 'PRODUCTION'
  endpoint?: string
  apiKey?: string | null
  clearApiKey?: boolean
  inrPerUnit: number
  webhookUrl?: string | null
}): Promise<FamGatewayInternal> {
  const providedKey = input.apiKey?.trim() ? input.apiKey.trim() : null
  const endpoint = (input.endpoint?.trim() || FAM_DEFAULT_ENDPOINT).replace(/\/+$/, '')
  const webhookUrl = input.webhookUrl?.trim() || defaultFamWebhookUrl()

  await prisma.famGatewayConfig.upsert({
    where: { id: 'fam' },
    create: {
      id: 'fam',
      enabled: input.enabled,
      environment: input.environment,
      endpoint,
      apiKeyEncrypted: providedKey ? encryptSecret(providedKey) : null,
      apiKeyHint: providedKey ? maskApiKey(providedKey) : null,
      inrPerUnit: input.inrPerUnit,
      webhookUrl,
    },
    update: {
      enabled: input.enabled,
      environment: input.environment,
      endpoint,
      inrPerUnit: input.inrPerUnit,
      webhookUrl,
      // An empty field means "keep the saved key"; removing one is explicit.
      ...(providedKey
        ? { apiKeyEncrypted: encryptSecret(providedKey), apiKeyHint: maskApiKey(providedKey) }
        : input.clearApiKey
          ? { apiKeyEncrypted: null, apiKeyHint: null }
          : {}),
    },
  })

  return getFamGateway()
}

/** Convert a store-currency amount (cents) into INR paise. */
export function toInrPaise(totalCents: number, currency: string, inrPerUnit: number): number {
  if (currency.toUpperCase() === 'INR') return totalCents
  return Math.round(totalCents * inrPerUnit)
}
