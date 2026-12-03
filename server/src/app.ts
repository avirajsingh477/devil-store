import express from 'express'
import cors from 'cors'
import cookieParser from 'cookie-parser'
import helmet from 'helmet'
import path from 'node:path'
import { existsSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { env } from './env.js'
import { globalLimiter } from './http/rateLimit.js'
import { verifyRequestOrigin, isAllowedOrigin } from './http/security.js'
import { errorHandler, notFoundHandler } from './http/errors.js'
import { optionalAuth } from './middleware/auth.js'
import { publicUploadDir } from './lib/storage.js'
import { authRouter } from './routes/auth.js'
import { catalogRouter } from './routes/catalog.js'
import { cartRouter } from './routes/cart.js'
import { ordersRouter } from './routes/orders.js'
import { accountRouter } from './routes/account.js'
import { reviewsRouter } from './routes/reviews.js'
import { wishlistRouter } from './routes/wishlist.js'
import { supportRouter } from './routes/support.js'
import { downloadsRouter } from './routes/downloads.js'
import { adminRouter } from './routes/admin/index.js'
import { paymentsRouter, famWebhookHandler } from './routes/payments.js'
import { webhookLimiter } from './http/rateLimit.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(here, '..')
const clientDist = path.resolve(serverRoot, '..', 'client', 'dist')

export const app = express()

app.disable('x-powered-by')
app.set('trust proxy', 1)

// Security headers — defense in depth
app.use(
  helmet({
    // Content Security Policy: restrict resource loading to same origin.
    // The API serves JSON and uploaded images; the storefront is served by
    // Nginx (or by this process) with its own headers.
    contentSecurityPolicy: {
      directives: {
        defaultSrc: ["'self'"],
        scriptSrc: ["'self'"],
        styleSrc: ["'self'", "'unsafe-inline'"],
        imgSrc: ["'self'", 'data:', 'blob:'],
        fontSrc: ["'self'", 'data:'],
        connectSrc: ["'self'"],
        frameAncestors: ["'none'"],
        baseUri: ["'self'"],
        formAction: ["'self'"],
        objectSrc: ["'none'"],
        upgradeInsecureRequests: env.isProduction ? [] : null,
      },
    },
    // Prevent clickjacking
    frameguard: { action: 'deny' },
    // Prevent MIME sniffing
    noSniff: true,
    // HSTS in production
    hsts: env.isProduction
      ? { maxAge: 31536000, includeSubDomains: true, preload: true }
      : false,
    // Cross-Origin policies
    crossOriginResourcePolicy: { policy: 'cross-origin' },
    crossOriginOpenerPolicy: { policy: 'same-origin' },
    referrerPolicy: { policy: 'strict-origin-when-cross-origin' },
    // Remove X-Powered-By (already disabled above)
    hidePoweredBy: true,
  }),
)

// Additional security headers
app.use((_req, res, next) => {
  res.setHeader('Permissions-Policy', 'camera=(), microphone=(), geolocation=(), payment=()')
  res.setHeader('X-DNS-Prefetch-Control', 'off')
  if (env.isProduction) {
    res.setHeader('Strict-Transport-Security', 'max-age=31536000; includeSubDomains; preload')
  }
  next()
})

app.use(
  cors({
    origin(origin, callback) {
      if (!origin) return callback(null, true)
      if (isAllowedOrigin(origin)) return callback(null, true)
      callback(null, false)
    },
    credentials: true,
    methods: ['GET', 'POST', 'PATCH', 'PUT', 'DELETE', 'OPTIONS'],
    allowedHeaders: ['Content-Type', 'Accept'],
  }),
)

app.use(
  express.json({
    limit: '1mb',
    // Webhooks are authenticated over the exact bytes the gateway signed, so the
    // raw body is kept alongside the parsed JSON.
    verify: (req, _res, buffer) => {
      ;(req as typeof req & { rawBody?: Buffer }).rawBody = Buffer.from(buffer)
    },
  }),
)
app.use(express.urlencoded({ extended: false, limit: '1mb' }))
app.use(cookieParser())

app.use(
  '/uploads',
  express.static(publicUploadDir, {
    maxAge: '7d',
    etag: true,
    setHeaders(res) {
      res.setHeader('X-Content-Type-Options', 'nosniff')
      res.setHeader('Cross-Origin-Resource-Policy', 'cross-origin')
      res.setHeader('Cache-Control', 'public, max-age=604800, immutable')
    },
  }),
)

app.get('/api/health', (_req, res) => {
  res.json({ ok: true, service: 'devil-store-api', time: new Date().toISOString() })
})

// Gateway callbacks are server-to-server: they carry no browser Origin, so they
// are mounted before the CSRF origin check and authenticate via HMAC signature.
app.post('/api/payments/fam/webhook', webhookLimiter, famWebhookHandler)

app.use('/api', globalLimiter, verifyRequestOrigin, optionalAuth)
app.use('/api/auth', authRouter)
app.use('/api/cart', cartRouter)
app.use('/api/orders', ordersRouter)
app.use('/api/payments', paymentsRouter)
app.use('/api/account', accountRouter)
app.use('/api/reviews', reviewsRouter)
app.use('/api/wishlist', wishlistRouter)
app.use('/api/support', supportRouter)
app.use('/api/deliveries', downloadsRouter)
app.use('/api/admin', adminRouter)
app.use('/api', catalogRouter)

app.use('/api', notFoundHandler)

// Single-process deployments can serve the built storefront from this server.
if (env.isProduction && existsSync(clientDist)) {
  app.use(express.static(clientDist, { maxAge: '1h', index: false }))
  app.get('*', (_req, res) => {
    res.sendFile(path.join(clientDist, 'index.html'))
  })
}

app.use(errorHandler)