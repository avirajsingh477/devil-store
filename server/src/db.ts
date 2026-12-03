import { PrismaClient } from '@prisma/client'
import { env } from './env.js'

declare global {
  // eslint-disable-next-line no-var
  var __devilStorePrisma: PrismaClient | undefined
}

export const prisma =
  globalThis.__devilStorePrisma ??
  new PrismaClient({
    log: env.isProduction ? ['error'] : ['error', 'warn'],
  })

if (!env.isProduction) globalThis.__devilStorePrisma = prisma
