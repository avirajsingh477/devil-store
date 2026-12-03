import { createCipheriv, createDecipheriv, randomBytes } from 'node:crypto'
import { env } from '../env.js'

const algorithm = 'aes-256-gcm'
const keyLength = 32 // 256 bits

/** Derive a steady encryption key from the ENCRYPTION_KEY env var (hex). */
function getKey(): Buffer {
  const hex = (env.encryptionKey ?? '').trim()
  if (!hex) throw new Error('ENCRYPTION_KEY not set')
  return Buffer.from(hex, 'hex')
}

/** Encrypt a JSON payload and return a base64 IV+ciphertext+tag string. */
export function encryptGatewaySecret(payload: Record<string, unknown>): string {
  const key = getKey()
  const iv = randomBytes(12) // GCM recommends 12‑byte IV
  const cipher = createCipheriv(algorithm, key, iv)
  let encrypted = Buffer.concat([cipher.update(JSON.stringify(payload)), cipher.final()])
  // Append the authentication tag
  const tag = cipher.getAuthTag()
  const result = Buffer.concat([iv, encrypted, tag])
  return result.toString('base64')
}

/** Decrypt a base64 IV+ciphertext+tag string back to the original JSON payload. */
export function decryptGatewaySecret(encoded: string): Record<string, unknown> {
  const key = getKey()
  const buf = Buffer.from(encoded, 'base64')
  if (buf.length < 16) throw new Error('Invalid encrypted payload')
  const iv = buf.subarray(0, 12)
  const tag = buf.subarray(buf.length - 16)
  const ciphertext = buf.subarray(12, buf.length - 16)
  const decipher = createDecipheriv(algorithm, key, iv)
  decipher.setAuthTag(tag)
  let decrypted = Buffer.concat([decipher.update(ciphertext), decipher.final()])
  const payload = JSON.parse(decrypted.toString('utf8'))
  return payload
}

/** Mask a secret for display: show only the first 4 and last 4 characters, replacing the middle with stars. */
export function maskSecret(secret: string): string {
  if (!secret) return ''
  if (secret.length <= 8) return secret.replace(/./g, '*')
  const prefix = secret.slice(0, 4)
  const suffix = secret.slice(-4)
  const middle = '*'.repeat(secret.length - 8)
  return `${prefix}${middle}${suffix}`
}
