/**
 * Prisma's `groupBy` return type is a conditional payload that only resolves
 * when the call is not nested inside a `$transaction` tuple. Rather than fight
 * the generics at every call site, counts are read through these helpers, which
 * validate the shape at runtime.
 */

function readCount(row: unknown): { key: string; count: number } | null {
  if (!row || typeof row !== 'object') return null
  const record = row as Record<string, unknown>
  const key = record.status ?? record.rating
  if (typeof key !== 'string' && typeof key !== 'number') return null
  const raw = record._count
  const total =
    raw && typeof raw === 'object' && '_all' in raw ? (raw as { _all?: unknown })._all : raw
  return { key: String(key), count: Number(total ?? 0) }
}

/** `{ OPEN: 3, FULFILLED: 12 }` from `groupBy({ by: ['status'], _count: { _all: true } })`. */
export function countMap(rows: readonly unknown[]): Record<string, number> {
  const result: Record<string, number> = {}
  for (const row of rows) {
    const parsed = readCount(row)
    if (parsed) result[parsed.key] = parsed.count
  }
  return result
}

/** The same payload as an ordered array, for chart-ready responses. */
export function countEntries(rows: readonly unknown[]): { key: string; count: number }[] {
  return rows.map(readCount).filter((entry): entry is { key: string; count: number } => entry !== null)
}
