import {
  createCipheriv,
  createDecipheriv,
  createHash,
  createHmac,
  randomBytes,
  timingSafeEqual,
  scryptSync,
} from 'node:crypto'
import bcrypt from 'bcryptjs'
import { env } from '../env.js'

const BCRYPT_ROUNDS = 12

export async function hashPassword(password: string): Promise<string> {
  return bcrypt.hash(password, BCRYPT_ROUNDS)
}

export async function verifyPassword(password: string, hash: string): Promise<boolean> {
  try {
    return await bcrypt.compare(password, hash)
  } catch {
    return false
  }
}

/** URL-safe opaque token (used for sessions, email links and guest carts). */
export function randomToken(bytes = 32): string {
  return randomBytes(bytes).toString('base64url')
}

export function sha256(value: string): string {
  return createHash('sha256').update(value).digest('hex')
}

export function safeEqual(a: string, b: string): boolean {
  const bufferA = Buffer.from(a)
  const bufferB = Buffer.from(b)
  if (bufferA.length !== bufferB.length) return false
  return timingSafeEqual(bufferA, bufferB)
}

// ---------------------------------------------------------------------------
// Encryption key management
// ---------------------------------------------------------------------------

/**
 * Derive a 32-byte AES key from the configured passphrase.
 *
 * v1 (legacy): SHA-256 of the raw passphrase — fast but not a proper KDF.
 * v2: scrypt with a fixed salt derived from the session secret. scrypt is
 * memory-hard and resistant to GPU/ASIC brute-force. New values are written
 * as v2; v1 values remain readable for backward compatibility.
 */
function legacyKey(): Buffer {
  const raw = env.encryptionKey
  if (/^[0-9a-f]{64}$/i.test(raw)) return Buffer.from(raw, 'hex')
  return createHash('sha256').update(raw).digest()
}

function modernKey(): Buffer {
  const raw = env.encryptionKey
  // Use the session secret as a per-deployment salt so that a leaked
  // encryption key alone is not enough to derive the AES key.
  const salt = createHash('sha256').update(`devil-store-kdf:${env.sessionSecret}`).digest()
  return scryptSync(raw, salt, 32, { N: 16384, r: 8, p: 1 })
}

function encryptionKey(version: 'v1' | 'v2'): Buffer {
  return version === 'v2' ? modernKey() : legacyKey()
}

/**
 * AES-256-GCM encryption for data that must never be readable at rest without
 * the application key: inventory keys, fulfilment payloads, gateway credentials.
 *
 * Format: <version>.<iv>.<authTag>.<ciphertext> (base64url parts)
 *   v1 — SHA-256 key derivation (legacy, still readable)
 *   v2 — scrypt key derivation (preferred for new values)
 */
export function encryptSecret(plaintext: string, version: 'v1' | 'v2' = 'v2'): string {
  const key = encryptionKey(version)
  const iv = randomBytes(12)
  const cipher = createCipheriv('aes-256-gcm', key, iv)
  const ciphertext = Buffer.concat([cipher.update(plaintext, 'utf8'), cipher.final()])
  const tag = cipher.getAuthTag()
  return [version, iv.toString('base64url'), tag.toString('base64url'), ciphertext.toString('base64url')].join('.')
}

export function decryptSecret(payload: string): string {
  const parts = payload.split('.')
  if (parts.length !== 4) throw new Error('Malformed encrypted payload')
  const [version, ivPart, tagPart, dataPart] = parts as [string, string, string, string]
  if (version !== 'v1' && version !== 'v2') throw new Error('Unknown encryption version')
  const key = encryptionKey(version as 'v1' | 'v2')
  const decipher = createDecipheriv('aes-256-gcm', key, Buffer.from(ivPart, 'base64url'))
  decipher.setAuthTag(Buffer.from(tagPart, 'base64url'))
  return Buffer.concat([decipher.update(Buffer.from(dataPart, 'base64url')), decipher.final()]).toString('utf8')
}

/**
 * Re-encrypt a value from the old KDF to the new one. Used during key rotation.
 * Returns null if the value cannot be decrypted (wrong key / corrupted).
 */
export function rotateSecret(payload: string): string | null {
  try {
    const plaintext = decryptSecret(payload)
    return encryptSecret(plaintext, 'v2')
  } catch {
    return null
  }
}

// ---------------------------------------------------------------------------
// TOTP (RFC 6238) for MFA
// ---------------------------------------------------------------------------

const TOTP_DIGITS = 6
const TOTP_PERIOD = 30 // seconds
const TOTP_WINDOW = 1 // allow ±1 step

/** Generate a random 20-byte TOTP secret, returned as base32. */
export function generateTotpSecret(): string {
  return base32Encode(randomBytes(20))
}

/** Generate a TOTP code for the given secret and time. */
export function generateTotp(secret: string, time?: number): string {
  const counter = Math.floor((time ?? Date.now() / 1000) / TOTP_PERIOD)
  const hmac = createHmacSha1(base32Decode(secret), counter)
  const offset = hmac[hmac.length - 1]! & 0x0f
  const code =
    ((hmac[offset]! & 0x7f) << 24) |
    ((hmac[offset + 1]! & 0xff) << 16) |
    ((hmac[offset + 2]! & 0xff) << 8) |
    (hmac[offset + 3]! & 0xff)
  return String(code % 10 ** TOTP_DIGITS).padStart(TOTP_DIGITS, '0')
}

/** Verify a TOTP code against a secret (with time window tolerance). */
export function verifyTotp(secret: string, code: string): boolean {
  if (!/^\d{6}$/.test(code)) return false
  const now = Math.floor(Date.now() / 1000)
  for (let i = -TOTP_WINDOW; i <= TOTP_WINDOW; i++) {
    const expected = generateTotp(secret, now + i * TOTP_PERIOD)
    if (safeEqual(expected, code)) return true
  }
  return false
}

/** Build an otpauth:// URI for QR code generation. */
export function totpUri(secret: string, account: string, issuer = 'Devil Store'): string {
  return `otpauth://totp/${encodeURIComponent(issuer)}:${encodeURIComponent(account)}?secret=${secret}&issuer=${encodeURIComponent(issuer)}&algorithm=SHA1&digits=${TOTP_DIGITS}&period=${TOTP_PERIOD}`
}

/** Generate 10 single-use backup codes (8 hex chars each). */
export function generateBackupCodes(): string[] {
  return Array.from({ length: 10 }, () => randomBytes(4).toString('hex'))
}

// ---------------------------------------------------------------------------
// Base32 helpers (RFC 4648)
// ---------------------------------------------------------------------------

const BASE32_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ234567'

function base32Encode(buffer: Buffer): string {
  let bits = 0
  let value = 0
  let output = ''
  for (let i = 0; i < buffer.length; i++) {
    value = (value << 8) | buffer[i]!
    bits += 8
    while (bits >= 5) {
      output += BASE32_ALPHABET[(value >>> (bits - 5)) & 31]!
      bits -= 5
    }
  }
  if (bits > 0) {
    output += BASE32_ALPHABET[(value << (5 - bits)) & 31]!
  }
  return output
}

function base32Decode(encoded: string): Buffer {
  const cleaned = encoded.replace(/=+$/, '').toUpperCase()
  let bits = 0
  let value = 0
  const output: number[] = []
  for (let i = 0; i < cleaned.length; i++) {
    const idx = BASE32_ALPHABET.indexOf(cleaned[i]!)
    if (idx === -1) throw new Error('Invalid base32 character')
    value = (value << 5) | idx
    bits += 5
    if (bits >= 8) {
      output.push((value >>> (bits - 8)) & 0xff)
      bits -= 8
    }
  }
  return Buffer.from(output)
}

function createHmacSha1(key: Buffer, counter: number): Buffer {
  const buf = Buffer.alloc(8)
  // Write counter as big-endian 64-bit
  let c = counter
  for (let i = 7; i >= 0; i--) {
    buf[i] = c & 0xff
    c = Math.floor(c / 256)
  }
  return createHmac('sha1', key).update(buf).digest()
}

/** Stable, non-reversible fingerprint for rate limiting / logging. */
export function fingerprint(value: string): string {
  return sha256(`${env.sessionSecret}:${value}`).slice(0, 32)
}