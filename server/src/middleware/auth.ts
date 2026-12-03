import type { NextFunction, Request, Response } from 'express'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { randomToken, sha256 } from '../lib/crypto.js'
import { ApiError } from '../http/errors.js'
import {
  canManageAdministrators,
  hasPermission,
  isAdminRole,
  permissionsForAdmin,
} from '../lib/adminAccess.js'

export const SESSION_COOKIE = 'ds_session'
export const CART_COOKIE = 'ds_cart'
/** Guest access token for an order created without an account. */
export const ORDER_ACCESS_COOKIE = 'ds_order_access'
export const SESSION_TTL_MS = 30 * 24 * 60 * 60 * 1000

export const baseCookieOptions = {
  httpOnly: true,
  sameSite: 'lax' as const,
  secure: env.isProduction,
  path: '/',
}

export type AdminRole = 'MAIN_OWNER' | 'SECOND_OWNER' | 'CO_OWNER'
export type AuthRole = 'CUSTOMER' | AdminRole

export type AuthUser = {
  id: string
  name: string
  email: string
  role: AuthRole
  adminScope: 'STORE' | 'BOTH' | null
  permissions: string[]
  isAdmin: boolean
  isOwner: boolean
  isMainOwner: boolean
  canStore: boolean
  canManageAdmins: boolean
  status: 'ACTIVE' | 'SUSPENDED'
  emailVerifiedAt: Date | null
  createdAt: Date
}

export type AuthContext = {
  user: AuthUser
  sessionId: string
}

type SessionUser = {
  id: string
  name: string
  email: string
  role: AuthRole
  adminScope: 'STORE' | 'BOTH' | null
  status: 'ACTIVE' | 'SUSPENDED'
  emailVerifiedAt: Date | null
  createdAt: Date
  adminPermissions?: { permission: string; allowed: boolean }[]
}

export function toAuthUser(user: SessionUser): AuthUser {
  const stored = (user.adminPermissions ?? [])
    .filter((permission) => permission.allowed)
    .map((permission) => permission.permission)
  const roleIsValid =
    isAdminRole(user.role) && !(user.role === 'MAIN_OWNER' && user.email.toLowerCase() !== env.admin.mainOwnerEmail)
  const permissions = roleIsValid
    ? permissionsForAdmin({
        role: user.role,
        adminScope: user.adminScope,
        stored,
      })
    : []
  const isAdmin = roleIsValid
  const isOwner = isAdmin && (user.role === 'MAIN_OWNER' || user.role === 'SECOND_OWNER')
  const isMainOwner = isAdmin && user.role === 'MAIN_OWNER'
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: roleIsValid ? (user.role as AdminRole) : 'CUSTOMER',
    adminScope: roleIsValid ? user.adminScope : null,
    permissions,
    isAdmin,
    isOwner,
    isMainOwner,
    canStore: isAdmin && (isOwner || user.adminScope === 'STORE' || user.adminScope === 'BOTH'),
    canManageAdmins: isAdmin && canManageAdministrators({ role: user.role, adminScope: user.adminScope, permissions }),
    status: user.status,
    emailVerifiedAt: user.emailVerifiedAt,
    createdAt: user.createdAt,
  }
}

/** Resolves the session cookie to a user. Never trusts cookies for role data. */
export async function resolveSession(req: Request): Promise<AuthContext | null> {
  const token = req.cookies?.[SESSION_COOKIE]
  if (!token || typeof token !== 'string') return null
  const session = await prisma.session.findUnique({
    where: { tokenHash: sha256(token) },
    include: {
      user: {
        include: {
          adminPermissions: { where: { allowed: true } },
        },
      },
    },
  })
  if (!session) return null
  if (session.expiresAt.getTime() < Date.now()) {
    await prisma.session.delete({ where: { id: session.id } }).catch(() => undefined)
    return null
  }
  if (session.user.status !== 'ACTIVE') return null
  return { sessionId: session.id, user: toAuthUser(session.user) }
}

export async function optionalAuth(req: Request, _res: Response, next: NextFunction) {
  try {
    const auth = await resolveSession(req)
    if (auth) req.auth = auth
    next()
  } catch (error) {
    next(error)
  }
}

export function requireAuth(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) return next(ApiError.unauthorized())
  next()
}

/** Store panel access. Administrator email must be verified. */
export function requireAdmin(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) return next(ApiError.unauthorized())
  if (!req.auth.user.isAdmin || !req.auth.user.canStore) {
    return next(ApiError.forbidden('Administrator access required'))
  }
  if (!req.auth.user.emailVerifiedAt) {
    return next(ApiError.forbidden('Verify your email address before using the admin panel'))
  }
  next()
}

/** Main Owner and Second Owner only. */
export function requireOwner(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) return next(ApiError.unauthorized())
  if (!req.auth.user.isOwner) return next(ApiError.forbidden('Owner access required'))
  if (!req.auth.user.emailVerifiedAt) {
    return next(ApiError.forbidden('Verify your email address before using ownership controls'))
  }
  next()
}

/** Main Owner only. */
export function requireMainOwner(req: Request, _res: Response, next: NextFunction) {
  if (!req.auth) return next(ApiError.unauthorized())
  if (!req.auth.user.isMainOwner) return next(ApiError.forbidden('Main Owner access required'))
  next()
}

export function requirePermission(permission: string) {
  return (req: Request, _res: Response, next: NextFunction) => {
    if (!req.auth) return next(ApiError.unauthorized())
    if (!req.auth.user.isAdmin) return next(ApiError.forbidden('Administrator access required'))
    if (!req.auth.user.emailVerifiedAt) {
      return next(ApiError.forbidden('Verify your email address before using the admin panel'))
    }
    if (!hasPermission(req.auth.user, permission)) {
      return next(ApiError.forbidden('Your administrator role does not include this permission'))
    }
    next()
  }
}

export async function createSession(
  req: Request,
  res: Response,
  userId: string,
  userAgent?: string,
  ttlMs = SESSION_TTL_MS,
) {
  const token = randomToken(32)
  const expiresAt = new Date(Date.now() + ttlMs)
  await prisma.session.create({
    data: {
      tokenHash: sha256(token),
      userId,
      expiresAt,
      userAgent: userAgent?.slice(0, 255),
      ip: req.ip?.slice(0, 60),
    },
  })
  res.cookie(SESSION_COOKIE, token, { ...baseCookieOptions, maxAge: ttlMs })
  return token
}

export async function destroySession(req: Request, res: Response) {
  const token = req.cookies?.[SESSION_COOKIE]
  if (token && typeof token === 'string') {
    await prisma.session.deleteMany({ where: { tokenHash: sha256(token) } })
  }
  res.clearCookie(SESSION_COOKIE, baseCookieOptions)
}

export async function revokeAllSessions(userId: string) {
  await prisma.session.deleteMany({ where: { userId } })
}

export function publicUser(user: AuthUser) {
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    adminScope: user.adminScope,
    permissions: user.permissions,
    isAdmin: user.isAdmin,
    isOwner: user.isOwner,
    isMainOwner: user.isMainOwner,
    canStore: user.canStore,
    emailVerified: Boolean(user.emailVerifiedAt),
    createdAt: user.createdAt,
  }
}
