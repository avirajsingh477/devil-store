import nodemailer, { type Transporter } from 'nodemailer'
import { appendFile, mkdir } from 'node:fs/promises'
import path from 'node:path'
import { fileURLToPath } from 'node:url'
import { env } from '../env.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const outboxDir = path.resolve(here, '..', '..', '.mail-outbox')

let transporter: Transporter | null | undefined

function getTransport(): Transporter | null {
  if (transporter !== undefined) return transporter
  if (!env.mail.host) {
    transporter = null
    return transporter
  }
  transporter = nodemailer.createTransport({
    host: env.mail.host,
    port: env.mail.port,
    secure: env.mail.secure,
    auth: env.mail.user ? { user: env.mail.user, pass: env.mail.pass } : undefined,
  })
  return transporter
}

export type MailMessage = {
  to: string
  subject: string
  html: string
  text: string
}

/**
 * Sends a transactional email. When SMTP is not configured (development) the
 * message is logged and written to server/.mail-outbox instead of pretending a
 * delivery happened — the return value tells the caller the truth.
 */
export async function sendMail(message: MailMessage): Promise<{ delivered: boolean }> {
  const transport = getTransport()
  if (!transport) {
    await mkdir(outboxDir, { recursive: true })
    const file = path.join(outboxDir, `${new Date().toISOString().replace(/[:.]/g, '-')}-${message.to.replace(/[^a-z0-9@.]/gi, '_')}.json`)
    await appendFile(file, JSON.stringify({ ...message, createdAt: new Date().toISOString() }, null, 2))
    console.info(`\n[mail:dev] → ${message.to}\n[mail:dev]   ${message.subject}\n[mail:dev]   written to ${path.relative(process.cwd(), file)}\n`)
    return { delivered: false }
  }
  await transport.sendMail({
    from: env.mail.from,
    to: message.to,
    subject: message.subject,
    html: message.html,
    text: message.text,
  })
  return { delivered: true }
}

export function isMailConfigured(): boolean {
  return Boolean(env.mail.host)
}
