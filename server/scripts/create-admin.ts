/**
 * Creates (or promotes) the first administrator.
 *
 *   bun run admin:create                       # uses ADMIN_EMAIL / ADMIN_PASSWORD from .env
 *   ADMIN_EMAIL=you@store.com ADMIN_PASSWORD='…' bun run admin:create
 *
 * Production requires an explicitly confirmed, strong password. Credentials are
 * never hardcoded and the password is only ever stored as a bcrypt hash.
 */
import { prisma } from '../src/db.js'
import { env } from '../src/env.js'
import { hashPassword } from '../src/lib/crypto.js'

const email = (process.env.ADMIN_EMAIL ?? env.admin.email).trim().toLowerCase()
const password = process.env.ADMIN_PASSWORD ?? env.admin.password
const name = (process.env.ADMIN_NAME ?? env.admin.name).trim() || 'Devil Store Admin'

function fail(message: string): never {
  console.error(`\n✖ ${message}\n`)
  process.exit(1)
}

if (!email || !email.includes('@')) fail('Set ADMIN_EMAIL to a valid email address.')
if (!password || password.length < 12) fail('Set ADMIN_PASSWORD to at least 12 characters.')
if (password.toLowerCase().includes('changeme') && env.isProduction) {
  fail('Refusing to use a placeholder ADMIN_PASSWORD in production.')
}
if (process.argv.includes('--confirm') === false && env.isProduction) {
  fail('Re-run with --confirm to create an administrator in production.')
}

const existing = await prisma.user.findUnique({ where: { email } })
const passwordHash = await hashPassword(password)

if (existing) {
  await prisma.user.update({
    where: { id: existing.id },
    data: { role: 'MAIN_OWNER', adminScope: 'BOTH', status: 'ACTIVE', passwordHash, name, emailVerifiedAt: existing.emailVerifiedAt ?? new Date() },
  })
  console.log(`✔ Promoted existing account ${email} to MAIN_OWNER and rotated its password.`)
} else {
  await prisma.user.create({
    data: {
      email,
      name,
      passwordHash,
      role: 'MAIN_OWNER',
      adminScope: 'BOTH',
      status: 'ACTIVE',
      emailVerifiedAt: new Date(),
    },
  })
  console.log(`✔ Created MAIN_OWNER administrator ${email}.`)
}

await prisma.$disconnect()