import { randomInt } from 'node:crypto'
import type { PrismaClient, Prisma } from '@prisma/client'
import { prisma } from '../db.js'

type Db = PrismaClient | Prisma.TransactionClient

const ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789'

function randomBlock(length: number): string {
  let out = ''
  for (let i = 0; i < length; i += 1) out += ALPHABET[randomInt(ALPHABET.length)]
  return out
}

/** Human-friendly order number: DS-260518-7K4Q */
export async function nextOrderNumber(db: Db = prisma): Promise<string> {
  const now = new Date()
  const stamp = `${String(now.getFullYear()).slice(2)}${String(now.getMonth() + 1).padStart(2, '0')}${String(now.getDate()).padStart(2, '0')}`
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = `DS-${stamp}-${randomBlock(4)}`
    const exists = await db.order.findUnique({ where: { orderNumber: candidate }, select: { id: true } })
    if (!exists) return candidate
  }
  return `DS-${stamp}-${randomBlock(8)}`
}

export async function nextTicketNumber(db: Db = prisma): Promise<string> {
  for (let attempt = 0; attempt < 8; attempt += 1) {
    const candidate = `TKT-${randomBlock(6)}`
    const exists = await db.supportTicket.findUnique({ where: { ticketNumber: candidate }, select: { id: true } })
    if (!exists) return candidate
  }
  return `TKT-${randomBlock(10)}`
}

export function slugify(value: string): string {
  return value
    .toLowerCase()
    .normalize('NFKD')
    .replace(/[^\w\s-]/g, '')
    .trim()
    .replace(/[\s_]+/g, '-')
    .replace(/-+/g, '-')
    .slice(0, 80)
}

export async function uniqueSlug(base: string, excludeId?: string): Promise<string> {
  const root = slugify(base) || 'product'
  let candidate = root
  let suffix = 2
  for (;;) {
    const existing = await prisma.product.findUnique({ where: { slug: candidate }, select: { id: true } })
    if (!existing || existing.id === excludeId) return candidate
    candidate = `${root}-${suffix}`
    suffix += 1
  }
}
