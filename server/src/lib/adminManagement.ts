import type { AdminScope, Prisma, Role } from '@prisma/client'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { ApiError } from '../http/errors.js'
import { audit } from './audit.js'
import { hashPassword, randomToken, sha256, verifyPassword } from './crypto.js'
import { sendMail } from './mailer.js'
import { adminInvitationEmail, verificationEmail } from './emails.js'
import {
  ALL_PERMISSIONS,
  CO_OWNER_GRANTABLE,
  STORE_PERMISSIONS,
  isAdminRole,
  normaliseCoOwnerPermissions,
  permissionsForAdmin,
  type AdminRole,
} from './adminAccess.js'
import type { AuthUser } from '../middleware/auth.js'

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000
const ADMIN_ROLES: AdminRole[] = ['MAIN_OWNER', 'SECOND_OWNER', 'CO_OWNER']

export type AdminSummary = ReturnType<typeof serialiseAdministrator>

function serialiseAdministrator(user: {
  id: string
  name: string
  email: string
  role: Role
  adminScope: AdminScope | null
  status: 'ACTIVE' | 'SUSPENDED'
  emailVerifiedAt: Date | null
  createdAt: Date
  adminPermissions: { permission: string; allowed: boolean }[]
  sessions: { lastUsedAt: Date }[]
}) {
  const stored = user.adminPermissions.filter((permission) => permission.allowed).map((permission) => permission.permission)
  const permissions = permissionsForAdmin({
    role: user.role,
    adminScope: user.adminScope,
    stored,
  })
  return {
    id: user.id,
    name: user.name,
    email: user.email,
    role: user.role,
    scope: user.adminScope,
    status: user.status,
    emailVerified: Boolean(user.emailVerifiedAt),
    lastLoginAt: user.sessions[0]?.lastUsedAt ?? null,
    createdAt: user.createdAt,
    permissions,
    isMainOwner: user.role === 'MAIN_OWNER',
    isOwner: user.role === 'MAIN_OWNER' || user.role === 'SECOND_OWNER',
  }
}

export async function listAdministrators() {
  const users = await prisma.user.findMany({
    where: { role: { in: ADMIN_ROLES as Role[] } },
    include: {
      adminPermissions: true,
      sessions: { orderBy: { lastUsedAt: 'desc' }, take: 1, select: { lastUsedAt: true } },
    },
    orderBy: { createdAt: 'asc' },
  })
  return users.map(serialiseAdministrator)
}

export async function listAdministratorInvitations() {
  const invitations = await prisma.adminInvitation.findMany({
    orderBy: { createdAt: 'desc' },
    take: 100,
    include: { invitedBy: { select: { name: true, email: true } } },
  })
  return invitations.map((invitation) => ({
    id: invitation.id,
    email: invitation.email,
    name: invitation.name,
    role: invitation.role,
    scope: invitation.scope,
    permissions: (invitation.permissions as string[] | null) ?? [],
    status:
      invitation.status === 'PENDING' && invitation.expiresAt.getTime() < Date.now() ? 'EXPIRED' : invitation.status,
    expiresAt: invitation.expiresAt,
    lastSentAt: invitation.lastSentAt,
    acceptedAt: invitation.acceptedAt,
    invitedBy: invitation.invitedBy ? { name: invitation.invitedBy.name, email: invitation.invitedBy.email } : null,
    createdAt: invitation.createdAt,
  }))
}

export async function accessCatalog() {
  return {
    store: STORE_PERMISSIONS,
        coOwnerGrantable: [...CO_OWNER_GRANTABLE],
    ownerPermissions: ALL_PERMISSIONS.map((permission) => permission.id),
    mainOwnerEmail: env.admin.mainOwnerEmail,
  }
}

function invitationUrl(token: string) {
  return `${env.appUrl}/admin-invite?token=${encodeURIComponent(token)}`
}

function invitationScope(role: AdminRole, requested: AdminScope): AdminScope {
  return role === 'SECOND_OWNER' ? 'BOTH' : requested
}

function coOwnerPermissionList(scope: AdminScope, requested: string[]): string[] {
  if (scope === 'STORE' && requested.length === 0) {
    return ['store.dashboard']
  }
  if (scope === 'BOTH' && requested.length === 0) {
    return ['store.dashboard']
  }
  return normaliseCoOwnerPermissions(scope, requested)
}

async function assertSecondOwnerSlotAvailable(
  options: { excludeUserId?: string; excludeInvitationId?: string } = {},
) {
  const { excludeUserId, excludeInvitationId } = options
  const [owners, pending] = await Promise.all([
    prisma.user.count({ where: { role: 'SECOND_OWNER', ...(excludeUserId ? { id: { not: excludeUserId } } : {}) } }),
    prisma.adminInvitation.count({
      where: {
        role: 'SECOND_OWNER',
        status: 'PENDING',
        expiresAt: { gt: new Date() },
        ...(excludeInvitationId ? { id: { not: excludeInvitationId } } : {}),
      },
    }),
  ])
  if (owners + pending > 0) {
    throw new ApiError(409, 'A Second Owner is already appointed. Remove that appointment first.', 'second_owner_exists')
  }
}

async function replacePermissions(
  tx: Prisma.TransactionClient,
  userId: string,
  permissions: string[],
) {
  await tx.adminPermission.deleteMany({ where: { userId } })
  if (permissions.length === 0) return
  await tx.adminPermission.createMany({
    data: permissions.map((permission) => ({
      userId,
      module: 'STORE',
      permission,
      allowed: true,
    })),
  })
}

function roleData(role: AdminRole, scope: AdminScope, permissions: string[]) {
  return {
    role: role as Role,
    adminScope: role === 'SECOND_OWNER' ? ('BOTH' as AdminScope) : scope,
  }
}

async function sendInvitation(invitation: {
  id: string
  email: string
  name: string
  role: Role
  scope: AdminScope
  permissions: Prisma.JsonValue | null
  message: string | null
  token: string
  invitedByName: string
}) {
  const { delivered } = await sendMail({
    to: invitation.email,
    ...adminInvitationEmail({
      name: invitation.name,
      role: invitation.role === 'SECOND_OWNER' ? 'Second Owner' : invitation.role === 'MAIN_OWNER' ? 'Main Owner' : 'Co-Owner',
      scope: invitation.scope === 'BOTH' ? 'Devil Store' : invitation.scope === 'STORE' ? 'Devil Store' : '',
      invitedBy: invitation.invitedByName,
      message: invitation.message,
      url: invitationUrl(invitation.token),
      expiresHours: 168,
    }),
  }).catch((error) => {
    console.error('[admin] invitation email failed', error)
    return { delivered: false }
  })
  return delivered
}

export async function createAdminInvitation(
  actor: AuthUser,
  input: {
    email: string
    name: string
    role: AdminRole
    scope: AdminScope
    permissions: string[]
    message?: string
  },
  ip?: string | null,
) {
  if (!actor.isOwner) throw ApiError.forbidden('Only an owner can invite administrators')
  if (input.role === 'SECOND_OWNER' && !actor.isMainOwner) {
    throw ApiError.forbidden('Only the Main Owner can appoint a Second Owner')
  }
  if (input.role === 'SECOND_OWNER') await assertSecondOwnerSlotAvailable()

  const normalizedEmail = input.email.trim().toLowerCase()
  const existing = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (existing && isAdminRole(existing.role)) {
    throw new ApiError(409, 'That email already belongs to an administrator.', 'already_administrator')
  }
  const duplicate = await prisma.adminInvitation.findFirst({
    where: { email: normalizedEmail, status: 'PENDING', expiresAt: { gt: new Date() } },
  })
  if (duplicate) throw new ApiError(409, 'An invitation is already pending for that email.', 'invitation_exists')

  const scope = invitationScope(input.role, input.scope)
  const permissions =
    input.role === 'SECOND_OWNER' ? [] : coOwnerPermissionList(scope, input.permissions)
  const token = randomToken(32)

  const invitation = await prisma.adminInvitation.create({
    data: {
      email: normalizedEmail,
      name: input.name,
      role: input.role as Role,
      scope,
      permissions: permissions as Prisma.InputJsonValue,
      message: input.message?.trim() || null,
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      invitedById: actor.id,
    },
  })

  const delivered = await sendInvitation({
    ...invitation,
    token,
    invitedByName: actor.name,
  })
  await audit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'admin.invitation_sent',
    entityType: 'AdminInvitation',
    entityId: invitation.id,
    metadata: { email: invitation.email, role: invitation.role, scope: invitation.scope, delivered },
    ip,
  })
  return { invitation, inviteUrl: invitationUrl(token), delivered }
}

export async function resendAdminInvitation(actor: AuthUser, id: string, ip?: string | null) {
  if (!actor.isOwner) throw ApiError.forbidden('Only an owner can resend invitations')
  const invitation = await prisma.adminInvitation.findUnique({ where: { id } })
  if (!invitation) throw ApiError.notFound('Invitation not found')
  if (invitation.status !== 'PENDING') throw new ApiError(409, 'This invitation is no longer pending.', 'invitation_not_pending')
  if (invitation.role === 'SECOND_OWNER' && !actor.isMainOwner) {
    throw ApiError.forbidden('Only the Main Owner can manage a Second Owner invitation')
  }
  const token = randomToken(32)
  const updated = await prisma.adminInvitation.update({
    where: { id },
    data: {
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      lastSentAt: new Date(),
    },
  })
  const delivered = await sendInvitation({
    ...updated,
    token,
    invitedByName: actor.name,
  })
  await audit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'admin.invitation_resent',
    entityType: 'AdminInvitation',
    entityId: id,
    metadata: { email: invitation.email, delivered },
    ip,
  })
  return { invitation: updated, inviteUrl: invitationUrl(token), delivered }
}

export async function cancelAdminInvitation(actor: AuthUser, id: string, ip?: string | null) {
  if (!actor.isOwner) throw ApiError.forbidden('Only an owner can cancel invitations')
  const invitation = await prisma.adminInvitation.findUnique({ where: { id } })
  if (!invitation) throw ApiError.notFound('Invitation not found')
  if (invitation.role === 'SECOND_OWNER' && !actor.isMainOwner) {
    throw ApiError.forbidden('Only the Main Owner can cancel a Second Owner invitation')
  }
  if (invitation.status !== 'PENDING') throw new ApiError(409, 'This invitation is no longer pending.', 'invitation_not_pending')
  const updated = await prisma.adminInvitation.update({ where: { id }, data: { status: 'CANCELLED' } })
  await audit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'admin.invitation_cancelled',
    entityType: 'AdminInvitation',
    entityId: id,
    metadata: { email: invitation.email },
    ip,
  })
  return updated
}

async function protectedTarget(actor: AuthUser, targetId: string) {
  const target = await prisma.user.findUnique({
    where: { id: targetId },
    include: { adminPermissions: true },
  })
  if (!target) throw ApiError.notFound('Administrator not found')
  if (target.role === 'MAIN_OWNER') {
    throw new ApiError(409, 'The Main Owner cannot be modified, suspended or removed.', 'main_owner_protected')
  }
  if (target.role === 'SECOND_OWNER' && !actor.isMainOwner) {
    throw ApiError.forbidden('Only the Main Owner can modify the Second Owner')
  }
  if (!isAdminRole(target.role)) throw new ApiError(409, 'That account is not an administrator.', 'not_administrator')
  return target
}

export async function updateAdministrator(
  actor: AuthUser,
  targetId: string,
  input: {
    role?: AdminRole
    scope?: AdminScope
    permissions?: string[]
    confirmEmail: string
  },
  ip?: string | null,
) {
  if (!actor.isOwner) throw ApiError.forbidden('Only an owner can change administrator access')
  if (actor.id === targetId) throw new ApiError(409, 'You cannot change your own administrator access.', 'self_edit')
  const target = await protectedTarget(actor, targetId)
  if (input.confirmEmail.toLowerCase() !== target.email.toLowerCase()) {
    throw new ApiError(400, 'Type the administrator email exactly to confirm.', 'confirmation_required')
  }

  const nextRole = (input.role ?? target.role) as AdminRole
  if (nextRole === 'MAIN_OWNER') throw ApiError.forbidden('There can only be one Main Owner')
  if (nextRole === 'SECOND_OWNER' && target.role !== 'SECOND_OWNER') {
    if (!actor.isMainOwner) throw ApiError.forbidden('Only the Main Owner can appoint a Second Owner')
    await assertSecondOwnerSlotAvailable({ excludeUserId: target.id })
  }
  if (target.role === 'SECOND_OWNER' && nextRole === 'CO_OWNER' && !actor.isMainOwner) {
    throw ApiError.forbidden('Only the Main Owner can demote the Second Owner')
  }

  const nextScope: AdminScope = nextRole === 'SECOND_OWNER' ? 'BOTH' : input.scope ?? target.adminScope ?? 'BOTH'
  const currentPermissions = target.adminPermissions.filter((permission) => permission.allowed).map((permission) => permission.permission)
  const nextPermissions =
    nextRole === 'SECOND_OWNER'
      ? []
      : coOwnerPermissionList(nextScope, input.permissions ?? currentPermissions)
  const data = roleData(nextRole, nextScope, nextPermissions)

  const updated = await prisma.$transaction(async (tx) => {
    const saved = await tx.user.update({ where: { id: target.id }, data })
    await replacePermissions(tx, target.id, nextRole === 'SECOND_OWNER' ? [] : nextPermissions)
    return saved
  })
  await prisma.session.deleteMany({ where: { userId: target.id } })
  await audit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'admin.access_updated',
    entityType: 'User',
    entityId: target.id,
    metadata: {
      targetEmail: target.email,
      fromRole: target.role,
      toRole: updated.role,
      scope: updated.adminScope,
      permissions: nextRole === 'SECOND_OWNER' ? 'ALL' : nextPermissions,
    },
    ip,
  })
  return { administrator: serialiseAdministrator({ ...updated, adminPermissions: [], sessions: [] }) }
}

export async function setAdministratorStatus(
  actor: AuthUser,
  targetId: string,
  action: 'suspend' | 'reactivate',
  confirmEmail: string,
  ip?: string | null,
) {
  if (!actor.isOwner) throw ApiError.forbidden('Only an owner can change administrator status')
  if (actor.id === targetId) throw new ApiError(409, 'You cannot suspend your own account.', 'self_edit')
  const target = await protectedTarget(actor, targetId)
  if (confirmEmail.toLowerCase() !== target.email.toLowerCase()) {
    throw new ApiError(400, 'Type the administrator email exactly to confirm.', 'confirmation_required')
  }
  const updated = await prisma.user.update({
    where: { id: target.id },
    data: {
      status: action === 'suspend' ? 'SUSPENDED' : 'ACTIVE',
      suspendedReason: action === 'suspend' ? 'Administrator access suspended by an owner.' : null,
    },
  })
  if (action === 'suspend') await prisma.session.deleteMany({ where: { userId: target.id } })
  await audit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: action === 'suspend' ? 'admin.suspended' : 'admin.reactivated',
    entityType: 'User',
    entityId: target.id,
    metadata: { targetEmail: target.email },
    ip,
  })
  return { id: updated.id, status: updated.status }
}

export async function revokeAdministrator(
  actor: AuthUser,
  targetId: string,
  confirmEmail: string,
  ip?: string | null,
) {
  if (!actor.isOwner) throw ApiError.forbidden('Only an owner can revoke administrator access')
  if (actor.id === targetId) throw new ApiError(409, 'You cannot revoke your own access.', 'self_edit')
  const target = await protectedTarget(actor, targetId)
  if (confirmEmail.toLowerCase() !== target.email.toLowerCase()) {
    throw new ApiError(400, 'Type the administrator email exactly to confirm.', 'confirmation_required')
  }
  await prisma.$transaction(async (tx) => {
    await tx.user.update({
      where: { id: target.id },
      data: { role: 'CUSTOMER', adminScope: null,  status: 'ACTIVE', suspendedReason: null },
    })
    await tx.adminPermission.deleteMany({ where: { userId: target.id } })
    await tx.adminInvitation.updateMany({
      where: { acceptedUserId: target.id, status: 'PENDING' },
      data: { status: 'CANCELLED' },
    })
  })
  await prisma.session.deleteMany({ where: { userId: target.id } })
  await audit({
    actorId: actor.id,
    actorEmail: actor.email,
    action: 'admin.access_revoked',
    entityType: 'User',
    entityId: target.id,
    metadata: { targetEmail: target.email },
    ip,
  })
  return { ok: true }
}

export async function invitationByToken(token: string) {
  const invitation = await prisma.adminInvitation.findUnique({
    where: { tokenHash: sha256(token) },
    include: { invitedBy: { select: { name: true, email: true } } },
  })
  if (!invitation) throw ApiError.notFound('Invitation not found')
  if (invitation.status !== 'PENDING' || invitation.expiresAt.getTime() < Date.now()) {
    throw new ApiError(400, 'This invitation is invalid, expired or already used.', 'invalid_invitation')
  }
  const user = await prisma.user.findUnique({ where: { email: invitation.email.trim().toLowerCase() } })
  return {
    invitation: {
      email: invitation.email,
      name: invitation.name,
      role: invitation.role,
      scope: invitation.scope,
      permissions: (invitation.permissions as string[] | null) ?? [],
      message: invitation.message,
      expiresAt: invitation.expiresAt,
      invitedBy: invitation.invitedBy ? invitation.invitedBy.name : 'Devil Store',
      hasAccount: Boolean(user),
      emailVerified: Boolean(user?.emailVerifiedAt),
    },
    record: invitation,
    user,
  }
}

async function issueVerification(userId: string) {
  const token = randomToken(32)
  await prisma.emailToken.create({
    data: {
      userId,
      tokenHash: sha256(token),
      type: 'VERIFY_EMAIL',
      expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
    },
  })
  const user = await prisma.user.findUniqueOrThrow({ where: { id: userId } })
  const url = `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`
  const { delivered } = await sendMail({ to: user.email, ...verificationEmail(user.name, url) }).catch((error) => {
    console.error('[admin] verification email failed', error)
    return { delivered: false }
  })
  return { delivered, url }
}

export async function acceptAdminInvitation(
  token: string,
  input: { name?: string; password?: string; confirmPassword?: string },
  signedIn?: AuthUser | null,
  ip?: string | null,
) {
  const { invitation, record, user } = await invitationByToken(token)
  if (invitation.role === 'MAIN_OWNER') {
    const mainOwner = await prisma.user.findFirst({ where: { role: 'MAIN_OWNER' } })
    if (mainOwner) throw new ApiError(409, 'A Main Owner already exists.', 'main_owner_exists')
  }
  if (invitation.role === 'SECOND_OWNER') {
    await assertSecondOwnerSlotAvailable({ excludeUserId: user?.id, excludeInvitationId: record.id })
  }

  let target = user
  if (target) {
    if (target.status === 'SUSPENDED') throw new ApiError(403, 'This account is suspended.', 'account_suspended')
    const signedInMatches = signedIn?.id === target.id
    if (!signedInMatches) {
      if (!input.password) {
        throw new ApiError(401, 'Sign in to this account or enter its password to accept the invitation.', 'sign_in_required')
      }
      const valid = await verifyPassword(input.password, target.passwordHash)
      if (!valid) throw new ApiError(401, 'Email or password is incorrect.', 'invalid_credentials')
    }
  } else {
    if (!input.name || input.name.trim().length < 2) {
      throw new ApiError(400, 'Enter your full name to create the account.', 'name_required')
    }
    if (!input.password || input.password.length < 10 || !/[A-Za-z]/.test(input.password) || !/[0-9]/.test(input.password)) {
      throw new ApiError(400, 'Use at least 10 characters with a letter and a number.', 'weak_password')
    }
    if (input.password !== input.confirmPassword) {
      throw new ApiError(400, 'Passwords do not match.', 'password_mismatch')
    }
    target = await prisma.user.create({
      data: {
        name: input.name.trim(),
        email: invitation.email.trim().toLowerCase(),
        passwordHash: await hashPassword(input.password),
      },
    })
  }

  const role = invitation.role as AdminRole
  if (!isAdminRole(role)) throw new ApiError(400, 'This invitation has an invalid role.', 'invalid_invitation')
  const scope = invitation.scope as AdminScope
  const permissions = (invitation.permissions as string[] | null) ?? []
  const data = roleData(role, scope, permissions)

  await prisma.$transaction(async (tx) => {
    await tx.user.update({ where: { id: target!.id }, data })
    await replacePermissions(tx, target!.id, role === 'SECOND_OWNER' ? [] : permissions)
    await tx.adminInvitation.update({
      where: { id: record.id },
      data: { status: 'ACCEPTED', acceptedAt: new Date(), acceptedUserId: target!.id },
    })
  })
  await prisma.session.deleteMany({ where: { userId: target.id } }).catch(() => undefined)

  const verification = target.emailVerifiedAt ? null : await issueVerification(target.id)
  await audit({
    actorId: target.id,
    actorEmail: target.email,
    action: 'admin.invitation_accepted',
    entityType: 'AdminInvitation',
    entityId: record.id,
    metadata: { role, scope, emailVerified: Boolean(target.emailVerifiedAt) },
    ip,
  })
  return {
    ok: true,
    email: target.email,
    role,
    requiresVerification: !target.emailVerifiedAt,
    verificationSent: Boolean(verification),
  }
}

/**
 * Secure bootstrap for the designated Main Owner. Never invents a password and
 * never marks an email verified on the owner's behalf.
 */
export async function bootstrapMainOwner() {
  const email = env.admin.mainOwnerEmail
  const existingMain = await prisma.user.findFirst({ where: { role: 'MAIN_OWNER' } })
  if (existingMain && existingMain.email.toLowerCase() !== email) {
    throw new Error(`A Main Owner already exists (${existingMain.email}); refusing to replace it.`)
  }

  const normalizedEmail = email.trim().toLowerCase()
  const user = await prisma.user.findUnique({ where: { email: normalizedEmail } })
  if (user) {
    const updated = await prisma.user.update({
      where: { id: user.id },
      data: { role: 'MAIN_OWNER', adminScope: 'BOTH',  status: 'ACTIVE' },
    })
    const verification = updated.emailVerifiedAt ? null : await issueVerification(updated.id)
    return {
      mode: 'promoted' as const,
      email,
      userId: updated.id,
      requiresVerification: !updated.emailVerifiedAt,
      verificationSent: Boolean(verification),
    }
  }

  const pending = await prisma.adminInvitation.findFirst({
    where: { email, role: 'MAIN_OWNER', status: 'PENDING', expiresAt: { gt: new Date() } },
  })
  const token = randomToken(32)
  const invitation = pending
    ? await prisma.adminInvitation.update({
        where: { id: pending.id },
        data: { tokenHash: sha256(token), expiresAt: new Date(Date.now() + INVITE_TTL_MS), lastSentAt: new Date() },
      })
    : await prisma.adminInvitation.create({
        data: {
          email,
          name: 'Main Owner',
          role: 'MAIN_OWNER',
          scope: 'BOTH',
          permissions: [] as Prisma.InputJsonValue,
          tokenHash: sha256(token),
          expiresAt: new Date(Date.now() + INVITE_TTL_MS),
        },
      })
  const delivered = await sendInvitation({
    ...invitation,
    token,
    invitedByName: 'Devil Store bootstrap',
  })
  return {
    mode: 'invited' as const,
    email,
    invitationId: invitation.id,
    inviteUrl: invitationUrl(token),
    delivered,
  }
}
