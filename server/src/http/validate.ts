import type { Request } from 'express'
import { z } from 'zod'

export function parseBody<T extends z.ZodTypeAny>(schema: T, req: Request): z.output<T> {
  return schema.parse(req.body)
}

export function parseQuery<T extends z.ZodTypeAny>(schema: T, req: Request): z.output<T> {
  return schema.parse(req.query)
}

export function parseParams<T extends z.ZodTypeAny>(schema: T, req: Request): z.output<T> {
  return schema.parse(req.params)
}
