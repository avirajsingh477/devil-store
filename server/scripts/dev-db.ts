/**
 * Local development database.
 *
 * Devil Store targets PostgreSQL in every environment. This helper runs PGlite —
 * the official PostgreSQL build compiled to WebAssembly — and exposes it over
 * the PostgreSQL wire protocol, so Prisma, migrations and SQL behave exactly as
 * they will against the PostgreSQL instance on the VPS. No administrator rights
 * and no system install are required.
 *
 *   bun run db:up     start (data persists in server/.pglite)
 *   bun run db:down   stop
 *
 * Production uses a regular PostgreSQL 16 server (see README).
 */
import { PGlite } from '@electric-sql/pglite'
import { PGLiteSocketServer } from '@electric-sql/pglite-socket'
import path from 'node:path'
import { fileURLToPath } from 'node:url'

const here = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(here, '..')
const dataDir = path.join(serverRoot, '.pglite')
const port = Number(process.env.PGPORT ?? 5433)
const host = '127.0.0.1'

const action = process.argv[2] ?? 'start'

if (action === 'stop') {
  console.log('[db] PGlite runs inside the `bun run db:up` process — stop that terminal (Ctrl+C).')
  process.exit(0)
}

console.log('[db] opening PGlite data directory', dataDir)
const db = await PGlite.create({ dataDir })
const server = new PGLiteSocketServer({ db, port, host, debug: false })

await server.start()
console.log(`[db] PostgreSQL (PGlite) listening on postgresql://postgres:postgres@${host}:${port}/postgres`)
console.log('[db] press Ctrl+C to stop')

const shutdown = async () => {
  console.log('\n[db] stopping…')
  await server.stop()
  await db.close()
  process.exit(0)
}
process.on('SIGINT', shutdown)
process.on('SIGTERM', shutdown)
await new Promise(() => {})
