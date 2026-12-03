import rateLimit from 'express-rate-limit'
import { env } from '../env.js'

const skip = () => env.nodeEnv === 'test'

const message = { error: 'Too many requests. Please wait a moment and try again.', code: 'rate_limited' }

export const globalLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 400,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message,
})

export const authLimiter = rateLimit({
  windowMs: 15 * 60 * 1000,
  limit: 20,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message: { error: 'Too many sign-in attempts. Try again in a few minutes.', code: 'rate_limited' },
})

export const registerLimiter = rateLimit({
  windowMs: 60 * 60 * 1000,
  limit: 8,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message: { error: 'Too many accounts created from this address. Try again later.', code: 'rate_limited' },
})

// Gateway callbacks are unauthenticated by cookie but signature-verified; the
// limit only protects the endpoint from floods.
export const webhookLimiter = rateLimit({
  windowMs: 60 * 1000,
  limit: 240,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message,
})

export const writeLimiter = rateLimit({
  windowMs: 10 * 60 * 1000,
  limit: 60,
  standardHeaders: 'draft-7',
  legacyHeaders: false,
  skip,
  message,
})
