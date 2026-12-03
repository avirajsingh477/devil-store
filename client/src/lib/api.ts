export class ApiError extends Error {
  status: number
  code?: string
  details?: unknown

  constructor(message: string, status: number, code?: string, details?: unknown) {
    super(message)
    this.name = 'ApiError'
    this.status = status
    this.code = code
    this.details = details
  }
}

type Body = Record<string, unknown> | unknown[] | FormData | undefined

async function request<T>(path: string, method: string, body?: Body, signal?: AbortSignal): Promise<T> {
  const isForm = body instanceof FormData
  const res = await fetch(`/api${path}`, {
    method,
    credentials: 'include',
    signal,
    headers: {
      Accept: 'application/json',
      ...(body && !isForm ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body ? { body: isForm ? body : JSON.stringify(body) } : {}),
  })

  if (res.status === 204) return undefined as T

  const text = await res.text()
  let data: unknown = undefined
  if (text) {
    try {
      data = JSON.parse(text)
    } catch {
      data = { error: text }
    }
  }

  if (!res.ok) {
    const record = (data ?? {}) as { error?: unknown; code?: string; details?: unknown }
    const message =
      typeof record.error === 'string' && record.error.trim()
        ? record.error
        : res.status === 429
          ? 'Too many requests. Please wait a moment and try again.'
          : `Request failed (${res.status})`
    throw new ApiError(message, res.status, record.code, record.details)
  }

  return data as T
}

export const api = {
  get: <T>(path: string, signal?: AbortSignal) => request<T>(path, 'GET', undefined, signal),
  post: <T>(path: string, body?: Body) => request<T>(path, 'POST', body),
  patch: <T>(path: string, body?: Body) => request<T>(path, 'PATCH', body),
  del: <T>(path: string, body?: Body) => request<T>(path, 'DELETE', body),
}

export function errorMessage(error: unknown) {
  if (error instanceof ApiError) return error.message
  if (error instanceof Error) return error.message
  return 'Something went wrong. Please try again.'
}

export function errorDetails(error: unknown): Record<string, unknown> | null {
  if (error instanceof ApiError && error.details && typeof error.details === 'object') {
    return error.details as Record<string, unknown>
  }
  return null
}

/** Build a query string, skipping empty values. */
export function query(params: Record<string, string | number | boolean | null | undefined>) {
  const search = new URLSearchParams()
  for (const [key, value] of Object.entries(params)) {
    if (value === undefined || value === null || value === '') continue
    search.set(key, String(value))
  }
  const result = search.toString()
  return result ? `?${result}` : ''
}
