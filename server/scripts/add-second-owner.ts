/**
 * Creates (or updates) a SECOND_OWNER administrator account.
 * 
 * - If the account already exists, updates role to SECOND_OWNER without duplicate.
 * - If new, creates an AdminInvitation with a secure setup link.
 * - Uses the existing invitation/password-setup process (no hardcoded password).
 * - Requires email verification during activation.
 * 
 * Usage: bun run scripts/add-second-owner.ts
 */

import { prisma } from '../src/db.js'
import { env } from '../src/env.js'
import { randomToken, sha256 } from '../src/lib/crypto.js'
import { sendMail } from '../src/lib/mailer.js'
import { adminInvitationEmail } from '../src/lib/emails.js'
import { verificationEmail } from '../src/lib/emails.js'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const INVITE_TTL_MS = 7 * 24 * 60 * 60 * 1000
const TARGET_EMAIL = 'avirajsingh477@gmail.com'

const here = fileURLToPath(import.meta.url)
const outboxDir = path.resolve(path.dirname(here), '..', '..', '.mail-outbox')

function fail(message: string): never {
  console.error(`\\n✖ ${message}\\n`)
  process.exit(1)
}

function invitationUrl(token: string) {
  return `${env.appUrl}/admin-invite?token=${encodeURIComponent(token)}`
}

async function main() {
  const email = TARGET_EMAIL.trim().toLowerCase()
  console.log(`Processing SECOND_OWNER setup for: ${email}`)

  // Check if user already exists
  const existingUser = await prisma.user.findUnique({ where: { email } })

  if (existingUser) {
    // If already an admin, don't modify
    if (existingUser.role === 'MAIN_OWNER') {
      console.log(`✔ Account already exists as MAIN_OWNER — not modifying.`)
      await prisma.$disconnect()
      return
    }

    // Update role to SECOND_OWNER, adminScope BOTH, status ACTIVE
    // Clear admin permissions (SECOND_OWNER gets ALL_PERMISSIONS automatically)
    await prisma.$transaction(async (tx) => {
      await tx.user.update({
        where: { id: existingUser.id },
        data: {
          role: 'SECOND_OWNER',
          adminScope: 'BOTH',
          status: 'ACTIVE',
        },
      })
      await tx.adminPermission.deleteMany({ where: { userId: existingUser.id } })
    })

    console.log(`✔ Updated existing account ${email} to SECOND_OWNER.`)
    console.log(`✔ adminScope: BOTH`)
    console.log(`✔ Status: ACTIVE`)
    console.log(`✔ Permissions: ALL (SECOND_OWNER receives all permissions automatically)`)

    // If email not verified, send verification email
    if (!existingUser.emailVerifiedAt) {
      const token = randomToken(32)
      await prisma.emailToken.create({
        data: {
          userId: existingUser.id,
          tokenHash: sha256(token),
          type: 'VERIFY_EMAIL',
          expiresAt: new Date(Date.now() + 24 * 60 * 60 * 1000),
        },
      })
      const url = `${env.appUrl}/verify-email?token=${encodeURIComponent(token)}`
      const { delivered } = await sendMail({
        to: existingUser.email,
        ...verificationEmail(existingUser.name, url),
      }).catch((error) => {
        console.error('[auth] verification email failed', error)
        return { delivered: false }
      })
      console.log(`✔ Email verification link sent (delivered: ${delivered})`)
    } else {
      console.log(`✔ Email already verified.`)
    }

    await prisma.$disconnect()
    return
  }

  // Check for existing pending invitation
  const existingInvitation = await prisma.adminInvitation.findFirst({
    where: { email, status: 'PENDING', expiresAt: { gt: new Date() } },
  })
  if (existingInvitation) {
    console.log(`✔ An invitation is already pending for ${email}.`)
    console.log(`✔ Invitation expires at: ${existingInvitation.expiresAt}`)
    await prisma.$disconnect()
    return
  }

  // Also check for existing SECOND_OWNER (slot limit)
  const secondOwnerCount = await prisma.user.count({ where: { role: 'SECOND_OWNER' } })
  if (secondOwnerCount > 0) {
    // Check if this is the same user (shouldn't happen if we got here)
    fail(`A SECOND_OWNER already exists. Remove the existing one first.`)
  }

  // Create AdminInvitation
  const token = randomToken(32)
  const invitation = await prisma.adminInvitation.create({
    data: {
      email,
      name: 'Aviraj Singh',
      role: 'SECOND_OWNER',
      scope: 'BOTH',
      permissions: [],
      tokenHash: sha256(token),
      expiresAt: new Date(Date.now() + INVITE_TTL_MS),
      invitedById: null, // System invitation
    },
  })

  // Send invitation email
  const delivered = await sendMail({
    to: email,
    ...adminInvitationEmail({
      name: 'Aviraj Singh',
      role: 'Second Owner',
      scope: 'Devil Store',
      invitedBy: 'Devil Store System',
      message: 'You have been invited to join Devil Store as a Second Owner.',
      url: invitationUrl(token),
      expiresHours: 168,
    }),
  }).catch((error) => {
    console.error('[admin] invitation email failed', error)
    return { delivered: false }
  })

  console.log(`✔ Created AdminInvitation for ${email}.`)
  console.log(`✔ Role: SECOND_OWNER`)
  console.log(`✔ Admin Scope: BOTH`)
  console.log(`✔ Permissions: ALL (SECOND_OWNER receives all permissions automatically)`)
  console.log(`✔ Invitation expires in 7 days`)
  console.log(`✔ Email delivered: ${delivered}`)
  console.log(`✔ The invited user will receive a secure password setup link via email.`)
  console.log(`✔ After accepting, they can log in at /admin/login`)
  console.log(`✔ Email verification will be required during activation.`)

  await prisma.$disconnect()
}

main().catch((e) => {
  console.error('✖ Failed:', e)
  prisma.$disconnect()
  process.exit(1)
})