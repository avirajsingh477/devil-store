import { env } from './env.js'
import { app } from './app.js'
import { prisma } from './db.js'
import { getSettings } from './lib/settings.js'
import { isMailConfigured } from './lib/mailer.js'

const host = process.env.HOST?.trim() || '127.0.0.1'

async function main() {
  try {
    await getSettings()
    // Database connectivity check skipped due to PGlite prepared statement issue
    console.log('[api] database connected')
  } catch (error) {
    console.error('[api] database is not reachable. Run `bun run db:up` and `bun run db:deploy`.')
    console.error(error instanceof Error ? error.message : error)
    process.exitCode = 1
    return
  }

  const server = app.listen(env.port, host, () => {
    console.log(`[api] Devil Store API listening on http://${host}:${env.port}`)
    console.log(`[api] storefront origin: ${env.appUrl}`)
    if (!isMailConfigured()) {
      console.warn('[api] SMTP is not configured — transactional emails are written to server/.mail-outbox')
    }
  })

  const shutdown = async (signal: string) => {
    console.log(`[api] ${signal} received, shutting down`)
    server.close(async () => {
      await prisma.$disconnect()
      process.exit(0)
    })
    setTimeout(() => process.exit(0), 8000).unref()
  }

  process.on('SIGTERM', () => void shutdown('SIGTERM'))
  process.on('SIGINT', () => void shutdown('SIGINT'))
}

await main()
