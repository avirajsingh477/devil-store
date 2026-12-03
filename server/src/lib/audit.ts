import { prisma } from '../db.js'
import type { Prisma } from '@prisma/client'

type AuditInput = {
  actorId?: string | null
  actorEmail?: string | null
  action: string
  entityType: string
  entityId?: string | null
  orderId?: string | null
  metadata?: Prisma.InputJsonValue
  ip?: string | null
}

/**
 * Append-only audit trail. Logging must never break the business operation that
 * produced it, so failures are reported and swallowed.
 */
export async function audit(input: AuditInput): Promise<void> {
  try {
    await prisma.auditLog.create({
      data: {
        actorId: input.actorId ?? null,
        actorEmail: input.actorEmail ?? null,
        action: input.action,
        entityType: input.entityType,
        entityId: input.entityId ?? null,
        orderId: input.orderId ?? null,
        metadata: input.metadata,
        ip: input.ip ?? null,
      },
    })
  } catch (error) {
    console.error('[audit] failed to write audit entry', error)
  }
}
