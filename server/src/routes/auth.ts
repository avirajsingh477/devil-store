import { Router, type Request, type Response } from 'express'
import { randomInt } from 'node:crypto'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { authLimiter, registerLimiter } from '../http/rateLimit.js'
import { parseBody } from '../http/validate.js'
import { z } from 'zod'
import {
  forgotPasswordSchema,
  loginSchema,
  mfaSchema,
  registerSchema,
  resetPasswordSchema,
  tokenSchema,
} from '../validation.js'
import {
  createSession,
  destroySession,
  publicUser,
  requireAuth,
  revokeAllSessions,
  toAuthUser,
} from '../middleware/auth.js'
import {
  hashPassword,
  randomToken,
  safeEqual,
  sha256,
  verifyPassword,
  generateTotpSecret,
  generateTotp,
  verifyTotp,
  totpUri,
  generateBackupCodes,
  encryptSecret,
  decryptSecret,
} from '../lib/crypto.js'
import {
  sendMail,
} from '../lib/mailer.js'
import {
  adminMfaEmail,
  resetPasswordEmail,
  verificationEmail,
} from '../lib/emails.js'
import { mergeGuestCart } from '../lib/cart.js'
import { audit } from '../lib/audit.js'

export const authRouter = Router()

// Hashing a throwaway value keeps failed logins for unknown emails as slow as
// real ones, so response time cannot be used to enumerate accounts.
const dummyHash = hashPassword(randomToken(16))

function verifyUrl(token: string) {
  return `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`
}
function resetUrl(token: string) {
  return `${env.appUrl}/reset-password?token=${encodeURIComponent(token)}`
}

async function issueEmailToken(userId: string, type: 'VERIFY_EMAIL' | 'RESET_PASSWORD', ttlMs: number) {
  const token = randomToken(32)
  await prisma.emailToken.create({
    data: { userId, tokenHash: sha256(token), type, expiresAt: new Date(Date.now() + ttlMs) },
  })
  return token
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

authRouter.post('/register', registerLimiter, asyncHandler(async (req, res) => {
  const data = parseBody(registerSchema, req)
  const normalizedEmail = data.email.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (existing) throw new ApiError(409, 'An account with this email already exists. Try signing in.', 'email_taken')

  const user = await prisma.user.create({
    data: {
      name: data.name,
      email: normalizedEmail,
      passwordHash: await hashPassword(data.password),
    },
  })

  const token = await issueEmailToken(user.id, 'VERIFY_EMAIL', 24 * 60 * 60 * 1000)
  const mail = verificationEmail(user.name, verifyUrl(token))
  const { delivered } = await sendMail({ to: user.email, ...mail }).catch((error) => {
    console.error('[auth] verification email failed', error)
    return { delivered: false }
  })

  await createSession(req, res, user.id, req.get('user-agent'))
  await mergeGuestCart(req, res, user.id)
  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.registered',
    entityType: 'User',
    entityId: user.id,
    ip: req.ip,
  })

  res.status(201).json({
    user: publicUser(toAuthUser(user)),
    verification: { sent: true, delivered },
  })
}))

// ---------------------------------------------------------------------------
// Login
// ---------------------------------------------------------------------------

authRouter.post('/login', authLimiter, asyncHandler(async (req, res) => {
  const data = parseBody(loginSchema, req)
  const { isAdminLogin = false } = req.body
  const normalizedEmail = data.email.trim().toLowerCase()
  const user = await prisma.user.findUnique({
    where: { email: normalizedEmail },
    include: { adminPermissions: { where: { allowed: true } } },
  })
  const valid = await verifyPassword(data.password, user?.passwordHash ?? (await dummyHash))

  if (!user || !valid) {
    throw new ApiError(401, 'Email or password is incorrect.', 'invalid_credentials')
  }
  if (user.status === 'SUSPENDED') {
    throw new ApiError(403, `${user.suspendedReason ?? 'This account is suspended. Contact support for help.'}`, 'account_suspended')
  }

  // CO_OWNER login
  if (user.role === 'CO_OWNER') {
    if (isAdminLogin) {
      const hasAdminPerm = user.adminPermissions?.some(perm => perm.allowed) || false
      if (!hasAdminPerm) {
        return res.json({
          mfaRequired: false,
          user: publicUser(toAuthUser(user)),
          role: 'CO_OWNER',
          redirectTo: '/login',
        })
      }
      const authUser = toAuthUser(user)
      await createSession(req, res, user.id, req.get('user-agent'), authUser.isAdmin ? env.admin.sessionTtlMs : undefined)
      await mergeGuestCart(req, res, user.id)
      await audit({
        actorId: user.id,
        actorEmail: user.email,
        action: 'admin.signed_in',
        entityType: 'User',
        entityId: user.id,
        ip: req.ip,
      })
      return res.json({ user: publicUser(authUser) })
    }
    const authUser = toAuthUser(user)
    await createSession(req, res, user.id, req.get('user-agent'), authUser.isAdmin ? env.admin.sessionTtlMs : undefined)
    await mergeGuestCart(req, res, user.id)
    await audit({
      actorId: user.id,
      actorEmail: user.email,
      action: 'account.signed_in',
      entityType: 'User',
      entityId: user.id,
      ip: req.ip,
    })
    return res.json({ user: publicUser(authUser) })
  }

  // Customer login
  const authUser = toAuthUser(user)
  await createSession(req, res, user.id, req.get('user-agent'), authUser.isAdmin ? env.admin.sessionTtlMs : undefined)
  await mergeGuestCart(req, res, user.id)
  await audit({
    actorId: user.id,
    actorEmail: user.email,
    action: 'account.signed_in',
    entityType: 'User',
    entityId: user.id,
    ip: req.ip,
  })

  res.json({ user: publicUser(authUser) })
}))

// ---------------------------------------------------------------------------
// TOTP MFA endpoints (owner-only, optional for customers)
// ---------------------------------------------------------------------------

/** Generate a TOTP secret and return QR URI + encrypted backup codes. */
authRouter.post('/totp/setup', authLimiter, requireAuth, asyncHandler(async (req, res) => {
  const user = req.auth!.user
  // Fetch fresh user from DB to read DB fields (totpSecret, totpEnabled, etc)
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } }) as any
  if (dbUser?.totpEnabled) throw new ApiError(400, 'TOTP is already enabled.')
  const secret = generateTotpSecret()
  await prisma.user.update({
    where: { id: user.id },
    data: { totpSecret: secret, totpEnabled: true } as any,
  })
  const uri = totpUri(secret, dbUser?.email ?? user.email, 'Devil Store')
  const backupCodes = generateBackupCodes()
  // Store backup codes encrypted so they never appear in plaintext responses
  const encryptedCodes = encryptSecret(JSON.stringify(backupCodes))
  await prisma.user.update({
    where: { id: user.id },
    data: { totpBackupCodes: encryptedCodes } as any,
  })
  res.json({
    secret,
    uri,
    backupCodes: encryptedCodes,
    message: 'Scan the QR code and save the backup codes. TOTP is now enabled.',
  })
}))

/** Validate a TOTP code and mark it as verified if this is the first success. */
authRouter.post('/totp/verify', authLimiter, requireAuth, asyncHandler(async (req, res) => {
  const user = req.auth!.user
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } }) as any
  const { code } = parseBody(z.object({ code: z.string() }), req)
  const valid = verifyTotp(dbUser?.totpSecret ?? '', code)
  if (!valid) throw new ApiError(401, 'Invalid TOTP code.', 'invalid_totp_code')
  // On first successful verification, ensure totpEnabled is true
  if (!dbUser?.totpEnabled) {
    await prisma.user.update({ where: { id: user.id }, data: { totpEnabled: true } as any })
  }
  res.json({ ok: true, message: 'TOTP verified successfully.' })
}))

/** Disable TOTP: verify the code + password, then clear all TOTP fields. */
authRouter.post('/totp/disable', authLimiter, requireAuth, asyncHandler(async (req, res) => {
  const user = req.auth!.user
  const dbUser = await prisma.user.findUnique({ where: { id: user.id } }) as any
  const { code } = parseBody(z.object({ code: z.string() }), req)
  const password = parseBody(z.object({ password: z.string() }), req).password
  const validPassword = await verifyPassword(password, dbUser?.passwordHash ?? '')
  const validCode = verifyTotp(dbUser?.totpSecret ?? '', code)
  if (!validPassword || !validCode) throw new ApiError(401, 'Invalid credentials or TOTP code.', 'invalid_credentials')
  await prisma.user.update({
    where: { id: user.id },
    data: {
      totpSecret: null,
      totpEnabled: false,
      totpBackupCodes: null,
    } as any,
  })
  res.json({ ok: true, message: 'TOTP disabled successfully.' })
}))

// ---------------------------------------------------------------------------
// Legacy MFA (admin challenge / code-based, unchanged)
// ---------------------------------------------------------------------------

authRouter.post('/mfa', authLimiter, asyncHandler(async (req, res) => {
  const data = parseBody(mfaSchema, req)
  const challenge = await prisma.adminMfaChallenge.findUnique({
    where: { tokenHash: sha256(data.challengeToken) },
    include: { user: { include: { adminPermissions: { where: { allowed: true } } } } },
  })
  if (!challenge || challenge.usedAt || challenge.expiresAt.getTime() < Date.now() || challenge.attempts >= 5) {
    throw new ApiError(400, 'This sign-in challenge is invalid or has expired. Sign in again.', 'invalid_mfa_challenge')
  }
  if (!safeEqual(sha256(data.code), challenge.codeHash)) {
    await prisma.adminMfaChallenge.update({
      where: { id: challenge.id },
      data: { attempts: { increment: 1 } },
    })
    throw new ApiError(401, 'That code is not correct.', 'invalid_mfa_code')
  }
  if (challenge.user.status !== 'ACTIVE') {
    throw new ApiError(403, 'This account is suspended.', 'account_suspended')
  }

  const consumed = await prisma.adminMfaChallenge.updateMany({
    where: { id: challenge.id, usedAt: null },
    data: { usedAt: new Date() },
  })
  if (consumed.count !== 1) throw new ApiError(400, 'This sign-in code was already used. Sign in again.', 'invalid_mfa_challenge')

  await createSession(req, res, challenge.userId, req.get('user-agent'), env.admin.sessionTtlMs)
  await mergeGuestCart(req, res, challenge.userId)
  await audit({
    actorId: challenge.userId,
    actorEmail: challenge.user.email,
    action: 'admin.signed_in_mfa',
    entityType: 'User',
    entityId: challenge.userId,
    ip: req.ip,
  })
  res.json({ user: publicUser(toAuthUser(challenge.user)) })
}))

// ---------------------------------------------------------------------------
// Logout
// ---------------------------------------------------------------------------

authRouter.post('/logout', asyncHandler(async (req, res) => {
  await destroySession(req, res)
  res.json({ ok: true })
}))

// ---------------------------------------------------------------------------
// Me / session
// ---------------------------------------------------------------------------

authRouter.get('/me', asyncHandler(async (req, res) => {
  if (!req.auth) return res.json({ user: null })
  const unreadTickets = await prisma.supportTicket.count({
    where: { userId: req.auth.user.id, status: { in: ['OPEN', 'PENDING', 'CUSTOMER_REPLY'] } },
  })
  res.json({ user: publicUser(req.auth.user), openTickets: unreadTickets })
}))

// ---------------------------------------------------------------------------
// Email verification
// ---------------------------------------------------------------------------

authRouter.get('/verify-email', authLimiter, asyncHandler(async (req, res) => {
  const { token } = parseBody(tokenSchema, req)
  const record = await prisma.emailToken.findUnique({ where: { tokenHash: sha256(token) } })
  if (!record || record.type !== 'VERIFY_EMAIL' || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'This verification link is invalid or has expired.', 'invalid_token')
  }
  await prisma.$transaction([
    prisma.user.update({ where: { id: record.userId }, data: { emailVerifiedAt: new Date() } }),
    prisma.emailToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ])
  res.json({ ok: true, message: 'Your email address is confirmed.' })
}))

authRouter.post('/resend-verification', authLimiter, requireAuth, asyncHandler(async (req, res) => {
  const auth = req.auth!
  if (auth.user.emailVerifiedAt) return res.json({ ok: true, alreadyVerified: true })
  const token = await issueEmailToken(auth.user.id, 'VERIFY_EMAIL', 24 * 60 * 60 * 1000)
  const result = await sendMail({ to: auth.user.email, ...verificationEmail(auth.user.name, verifyUrl(token)) }).catch((error) => {
    console.error('[auth] reset email failed', error)
    return { delivered: false }
  })
  const { delivered } = result
  res.json({ ok: true, sent: true, delivered })
}))

// ---------------------------------------------------------------------------
// Forgot / reset password
// ---------------------------------------------------------------------------

authRouter.post('/forgot-password', authLimiter, asyncHandler(async (req, res) => {
  const { email } = parseBody(forgotPasswordSchema, req)
  const normalizedEmail = email.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  // Always answer the same way so the endpoint cannot enumerate accounts.
  if (user) {
    const token = await issueEmailToken(user.id, 'RESET_PASSWORD', 60 * 60 * 1000)
    await sendMail({ to: user.email, ...resetPasswordEmail(user.name, resetUrl(token)) }).catch((error) =>
      console.error('[auth] reset email failed', error),
    )
  }
  res.json({ ok: true, message: 'If an account exists for that email, a reset link is on its way.' })
}))

authRouter.post('/reset-password', authLimiter, asyncHandler(async (req, res) => {
  const data = parseBody(resetPasswordSchema, req)
  const record = await prisma.emailToken.findUnique({ where: { tokenHash: sha256(data.token) } })
  if (!record || record.type !== 'RESET_PASSWORD' || record.usedAt || record.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'This reset link is invalid or has expired.', 'invalid_token')
  }
  await prisma.$transaction([
    prisma.user.update({
      where: { id: record.userId },
      data: { passwordHash: await hashPassword(data.password) },
    }),
    prisma.emailToken.update({ where: { id: record.id }, data: { usedAt: new Date() } }),
  ])
  await revokeAllSessions(record.userId)
  await audit({
    actorId: record.userId,
    action: 'account.password_reset',
    entityType: 'User',
    entityId: record.userId,
    ip: req.ip,
  })
  res.json({ ok: true, message: 'Your password has been updated. You can sign in now.' })
}))