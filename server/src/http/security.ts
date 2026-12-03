import type { NextFunction, Request, Response } from 'express'
import { env } from '../env.js'
import { ApiError } from './errors.js'

const MUTATING = new Set(['POST', 'PUT', 'PATCH', 'DELETE'])
const LOOPBACK_HOSTS = ['localhost', '127.0.0.1']

/**
 * Visiting the dev storefront on 127.0.0.1 instead of localhost is the same
 * origin to the developer, so treat the two loopback hostnames as one.
 */
function loopbackAliases(url: string): string[] {
  try {
    const parsed = new URL(url)
    if (!LOOPBACK_HOSTS.includes(parsed.hostname)) return []
    return LOOPBACK_HOSTS.map((host) => {
      const clone = new URL(parsed.toString())
      clone.hostname = host
      return clone.origin
    })
  } catch {
    return []
  }
}

/**
 * CSRF defence for cookie-authenticated mutations: browsers always attach an
 * Origin (or at least a Referer) to cross-site form/fetch requests, so a
 * mismatched origin is rejected. Combined with SameSite=Lax session cookies this
 * closes the classic cross-site POST vector without breaking same-origin API use.
 */
export function isAllowedOrigin(origin: string): boolean {
  const allowed = new Set([
    env.appUrl,
    ...env.corsOrigins,
    ...loopbackAliases(env.appUrl),
    `http://127.0.0.1:${env.port}`,
  ])
  return allowed.has(origin)
}

export function verifyRequestOrigin(req: Request, _res: Response, next: NextFunction) {
  if (!MUTATING.has(req.method)) return next()
  const origin = req.get('origin')
  if (origin) {
    if (!isAllowedOrigin(origin)) return next(ApiError.forbidden('Cross-origin request rejected'))
    return next()
  }
  const referer = req.get('referer')
  if (referer) {
    try {
      const refOrigin = new URL(referer).origin
      if (!isAllowedOrigin(refOrigin)) return next(ApiError.forbidden('Cross-origin request rejected'))
    } catch {
      return next(ApiError.forbidden('Invalid request origin'))
    }
  }
  next()
}

export function noStore(_req: Request, res: Response, next: NextFunction) {
  res.setHeader('Cache-Control', 'no-store')
  next()
}
