import type { NextFunction, Request, Response } from 'express'
import { ZodError } from 'zod'
import { Prisma } from '@prisma/client'
import { env } from '../env.js'

export class ApiError extends Error {
  status: number
  code: string
  details?: unknown

  constructor(status: number, message: string, code = 'error', details?: unknown) {
    super(message)
    this.status = status
    this.code = code
    this.details = details
  }

  static badRequest(message = 'Invalid request', details?: unknown) {
    return new ApiError(400, message, 'bad_request', details)
  }
  static unauthorized(message = 'You need to sign in to continue') {
    return new ApiError(401, message, 'unauthorized')
  }
  static forbidden(message = 'You do not have access to this resource') {
    return new ApiError(403, message, 'forbidden')
  }
  static notFound(message = 'Not found') {
    return new ApiError(404, message, 'not_found')
  }
  static conflict(message = 'Conflict', details?: unknown) {
    return new ApiError(409, message, 'conflict', details)
  }
  static tooMany(message = 'Too many requests') {
    return new ApiError(429, message, 'rate_limited')
  }
}

export function asyncHandler<T extends Request = Request>(
  handler: (req: T, res: Response, next: NextFunction) => Promise<unknown> | unknown,
) {
  return (req: Request, res: Response, next: NextFunction) => {
    Promise.resolve(handler(req as T, res, next)).catch(next)
  }
}

export function notFoundHandler(req: Request, res: Response) {
  res.status(404).json({ error: 'Not found', code: 'not_found', path: req.path })
}

export function errorHandler(error: unknown, _req: Request, res: Response, _next: NextFunction) {
  if (error instanceof ApiError) {
    res.status(error.status).json({
      error: error.message,
      code: error.code,
      ...(error.details ? { details: error.details } : {}),
    })
    return
  }

  if (error instanceof ZodError) {
    res.status(400).json({
      error: 'Please check the highlighted fields',
      code: 'validation_error',
      details: error.flatten(),
    })
    return
  }

  if (error instanceof Prisma.PrismaClientKnownRequestError) {
    if (error.code === 'P2002') {
      const target = Array.isArray(error.meta?.target) ? (error.meta?.target as string[]).join(', ') : 'field'
      res.status(409).json({ error: `A record with this ${target} already exists`, code: 'conflict' })
      return
    }
    if (error.code === 'P2025') {
      res.status(404).json({ error: 'Record not found', code: 'not_found' })
      return
    }
  }

  if (env.isProduction) {
    console.error('[api] unhandled error', error)
    res.status(500).json({ error: 'Something went wrong. Please try again.', code: 'internal_error' })
    return
  }

  console.error('[api] unhandled error', error)
  res.status(500).json({
    error: error instanceof Error ? error.message : 'Internal server error',
    code: 'internal_error',
  })
}
