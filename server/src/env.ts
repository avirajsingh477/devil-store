import dotenv from 'dotenv'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(here, '..')

// Local development keeps one .env at the repository root; the API also accepts
// a server/.env for overrides. Real environments (systemd / Docker) provide
// variables directly — dotenv never overrides an existing value.
dotenv.config({ path: path.resolve(serverRoot, '.env') })
dotenv.config({ path: path.resolve(serverRoot, '..', '.env') })

function str(name: string, fallback?: string): string {
  const value = process.env[name]?.trim()
  if (value && value.length > 0) return value
  if (fallback !== undefined) return fallback
  throw new Error(`Missing required environment variable ${name}`)
}

function bool(name: string, fallback = false): boolean {
  const value = process.env[name]?.trim().toLowerCase()
  if (!value) return fallback
  return value === 'true' || value === '1' || value === 'yes'
}

const appUrl = str('APP_URL', 'http://localhost:5173').replace(/\/$/, '')
export const env = {
  nodeEnv: str('NODE_ENV', 'development'),
  isProduction: str('NODE_ENV', 'development') === 'production',
  isTest: str('NODE_ENV', 'development') === 'test',
  port: Number(str('PORT', '4000')),
  appUrl,
  corsOrigins: str('CORS_ORIGINS', 'http://localhost:5173')
    .split(',')
    .map((o) => o.trim())
    .filter(Boolean),
  sessionSecret: str('SESSION_SECRET'),
  encryptionKey: str('ENCRYPTION_KEY'),
  storeOpen: bool('STORE_OPEN', true),
  requireEmailVerification: bool('REQUIRE_EMAIL_VERIFICATION', false),
  databaseUrl: str('DATABASE_URL'),
  admin: {
    email: process.env.ADMIN_EMAIL?.trim() ?? '',
    password: process.env.ADMIN_PASSWORD ?? '',
    name: process.env.ADMIN_NAME?.trim() ?? 'Devil Store Admin',
    /** The only address that may hold MAIN_OWNER. */
    mainOwnerEmail: (process.env.MAIN_OWNER_EMAIL ?? 'dhruv.chaudhary578@gmail.com').trim().toLowerCase(),
    /** Administrators get a shorter session than customers. */
    sessionTtlMs: 12 * 60 * 60 * 1000,
  },
  mail: {
    host: process.env.SMTP_HOST?.trim() ?? '',
    port: Number(process.env.SMTP_PORT ?? 587),
    secure: bool('SMTP_SECURE', false),
    user: process.env.SMTP_USER?.trim() ?? '',
    pass: process.env.SMTP_PASS ?? '',
    from: process.env.MAIL_FROM?.trim() ?? 'Devil Store <no-reply@devilstore.example>',
  },
  payments: {
    provider: str('PAYMENT_PROVIDER', 'manual'),
    manualInstructions:
      process.env.PAYMENT_MANUAL_INSTRUCTIONS?.trim() ??
      'Complete your payment and quote your order number. We fulfil the order once payment is confirmed.',
  },
}

const DEV_PLACEHOLDERS = [
  'dev-only-session-secret-change-me-0000000000000000',
  'dev-only-encryption-key-change-me-000000000000',
]

if (env.isProduction) {
  const problems: string[] = []
  if (env.sessionSecret.length < 40) problems.push('SESSION_SECRET must be at least 40 characters')
  if (env.encryptionKey.length < 32) problems.push('ENCRYPTION_KEY must be at least 32 characters')
  if (DEV_PLACEHOLDERS.includes(env.sessionSecret)) problems.push('SESSION_SECRET is a development placeholder')
  if (DEV_PLACEHOLDERS.includes(env.encryptionKey)) problems.push('ENCRYPTION_KEY is a development placeholder')
  if (!env.appUrl.startsWith('https://')) problems.push('APP_URL must use https in production (secure cookies)')
  if (problems.length > 0) {
    throw new Error(`Refusing to start in production:\n  - ${problems.join('\n  - ')}`)
  }
}
