import { Router } from 'express'
import { prisma } from '../db.js'
import { env } from '../env.js'
import { asyncHandler, ApiError } from '../http/errors.js'
import { parseBody } from '../http/validate.js'
import { ticketReplySchema, ticketSchema } from '../validation.js'
import { nextTicketNumber } from '../lib/identifiers.js'
import { requireAuth } from '../middleware/auth.js'
import { writeLimiter } from '../http/rateLimit.js'
import { noStore } from '../http/security.js'
import { audit } from '../lib/audit.js'

export const supportRouter = Router()

supportRouter.post(
  '/tickets',
  writeLimiter,
  asyncHandler(async (req, res) => {
    const data = parseBody(ticketSchema, req)
    const normalizedEmail = data.email.trim().toLowerCase()

    let orderId: string | null = null
    if (data.orderNumber) {
      const order = await prisma.order.findUnique({
        where: { orderNumber: data.orderNumber.toUpperCase() },
        select: { id: true, userId: true, email: true },
      })
      if (!order || (order.userId && order.userId !== req.auth?.user.id) || (!order.userId && order.email !== normalizedEmail)) {
        throw ApiError.badRequest('We could not match that order number to your email address.')
      }
      orderId = order.id
    }

    const ticket = await prisma.supportTicket.create({
      data: {
        ticketNumber: await nextTicketNumber(),
        userId: req.auth?.user.id ?? null,
        orderId,
        name: data.name,
        email: normalizedEmail,
        subject: data.subject,
        status: 'OPEN',
        messages: {
          create: {
            authorId: req.auth?.user.id ?? null,
            authorRole: 'CUSTOMER',
            authorName: data.name,
            body: data.message,
          },
        },
      },
    })

    await audit({
      actorId: req.auth?.user.id,
      actorEmail: normalizedEmail,
      action: 'support.ticket_created',
      entityType: 'SupportTicket',
      entityId: ticket.id,
      orderId,
      metadata: { ticketNumber: ticket.ticketNumber },
      ip: req.ip,
    })

    res.status(201).json({
      ticket: { ticketNumber: ticket.ticketNumber, subject: ticket.subject, createdAt: ticket.createdAt },
      message: `Ticket ${ticket.ticketNumber} created. We reply to ${normalizedEmail} and to your account.`,
      supportEmail: (await prisma.adminSettings.findUnique({ where: { id: 'singleton' } }))?.supportEmail ?? env.appUrl,
    })
  }),
)

supportRouter.get(
  '/tickets',
  requireAuth,
  noStore,
  asyncHandler(async (req, res) => {
    const tickets = await prisma.supportTicket.findMany({
      where: { userId: req.auth!.user.id },
      orderBy: { updatedAt: 'desc' },
      include: {
        _count: { select: { messages: true } },
        order: { select: { orderNumber: true } },
        messages: { orderBy: { createdAt: 'desc' }, take: 1, select: { body: true, createdAt: true, authorRole: true } },
      },
    })
    res.json({
      tickets: tickets.map((ticket) => ({
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        status: ticket.status,
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        updatedAt: ticket.updatedAt,
        messageCount: ticket._count.messages,
        orderNumber: ticket.order?.orderNumber ?? null,
        lastMessage: ticket.messages[0] ?? null,
      })),
    })
  }),
)

supportRouter.get(
  '/tickets/:ticketNumber',
  requireAuth,
  noStore,
  asyncHandler(async (req, res) => {
    const ticket = await prisma.supportTicket.findUnique({
      where: { ticketNumber: String(req.params.ticketNumber) },
      include: {
        messages: { orderBy: { createdAt: 'asc' } },
        order: { select: { orderNumber: true } },
      },
    })
    if (!ticket) throw ApiError.notFound('Ticket not found')
    if (ticket.userId !== req.auth!.user.id && !req.auth!.user.isAdmin) {
      throw ApiError.notFound('Ticket not found')
    }
    res.json({
      ticket: {
        id: ticket.id,
        ticketNumber: ticket.ticketNumber,
        subject: ticket.subject,
        status: ticket.status,
        priority: ticket.priority,
        createdAt: ticket.createdAt,
        orderNumber: ticket.order?.orderNumber ?? null,
        messages: ticket.messages.map((message) => ({
          id: message.id,
          body: message.body,
          authorName: message.authorName,
          authorRole: message.authorRole,
          createdAt: message.createdAt,
        })),
      },
    })
  }),
)

supportRouter.post(
  '/tickets/:ticketNumber/messages',
  requireAuth,
  writeLimiter,
  asyncHandler(async (req, res) => {
    const data = parseBody(ticketReplySchema, req)
    const ticket = await prisma.supportTicket.findUnique({ where: { ticketNumber: String(req.params.ticketNumber) } })
    if (!ticket || ticket.userId !== req.auth!.user.id) throw ApiError.notFound('Ticket not found')
    if (ticket.status === 'CLOSED') throw new ApiError(400, 'This ticket is closed. Open a new one if you still need help.')

    await prisma.$transaction([
      prisma.supportMessage.create({
        data: {
          ticketId: ticket.id,
          authorId: req.auth!.user.id,
          authorRole: 'CUSTOMER',
          authorName: req.auth!.user.name,
          body: data.body,
        },
      }),
      prisma.supportTicket.update({ where: { id: ticket.id }, data: { status: 'CUSTOMER_REPLY' } }),
    ])
    res.status(201).json({ ok: true })
  }),
)
