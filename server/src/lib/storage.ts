import multer from 'multer'
import path from 'node:path'
import { mkdirSync, openSync, readSync, closeSync, unlinkSync } from 'node:fs'
import { fileURLToPath } from 'node:url'
import { randomToken } from './crypto.js'
import { ApiError } from '../http/errors.js'

const here = path.dirname(fileURLToPath(import.meta.url))
const serverRoot = path.resolve(here, '..', '..')

export const publicUploadDir = path.join(serverRoot, 'uploads')
export const privateUploadDir = path.join(serverRoot, 'private-uploads')

for (const dir of [publicUploadDir, path.join(publicUploadDir, 'products'), privateUploadDir]) {
  mkdirSync(dir, { recursive: true })
}

const IMAGE_TYPES = new Map([
  ['image/jpeg', '.jpg'],
  ['image/png', '.png'],
  ['image/webp', '.webp'],
  ['image/gif', '.gif'],
])

const FILE_EXTENSIONS = new Set(['.zip', '.pdf', '.txt', '.png', '.jpg', '.jpeg'])

export const imageUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, publicUploadDir),
    filename: (_req, file, cb) => {
      const ext = IMAGE_TYPES.get(file.mimetype) ?? '.bin'
      cb(null, `${Date.now()}-${randomToken(8)}${ext}`)
    },
  }),
  limits: { fileSize: 5 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    if (!IMAGE_TYPES.has(file.mimetype)) {
      cb(new ApiError(400, 'Images must be JPG, PNG, WebP or GIF.', 'invalid_file_type'))
      return
    }
    cb(null, true)
  },
})

export const deliveryUpload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, privateUploadDir),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).toLowerCase()
      cb(null, `${Date.now()}-${randomToken(10)}${FILE_EXTENSIONS.has(ext) ? ext : ''}`)
    },
  }),
  limits: { fileSize: 20 * 1024 * 1024, files: 1 },
  fileFilter: (_req, file, cb) => {
    const ext = path.extname(file.originalname).toLowerCase()
    if (!FILE_EXTENSIONS.has(ext)) {
      cb(new ApiError(400, 'Attachments must be ZIP, PDF, TXT, PNG or JPG.', 'invalid_file_type'))
      return
    }
    cb(null, true)
  },
})

function readHeader(filePath: string, length = 12): Buffer {
  const buffer = Buffer.alloc(length)
  const fd = openSync(filePath, 'r')
  try {
    readSync(fd, buffer, 0, length, 0)
  } finally {
    closeSync(fd)
  }
  return buffer
}

/**
 * Mime types are supplied by the client, so the bytes are checked too. A file
 * that does not match its claimed kind is deleted and rejected.
 */
export function assertUploadedImage(filePath: string) {
  const header = readHeader(filePath)
  const isJpeg = header[0] === 0xff && header[1] === 0xd8 && header[2] === 0xff
  const isPng = header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a]))
  const isWebp = header.subarray(0, 4).toString('ascii') === 'RIFF' && header.subarray(8, 12).toString('ascii') === 'WEBP'
  const isGif = header.subarray(0, 4).toString('ascii') === 'GIF8'
  if (!isJpeg && !isPng && !isWebp && !isGif) {
    try {
      unlinkSync(filePath)
    } catch {
      /* ignore */
    }
    throw new ApiError(400, 'That file is not a valid image.', 'invalid_file')
  }
}

export function assertUploadedDelivery(filePath: string, originalName: string) {
  const ext = path.extname(originalName).toLowerCase()
  const header = readHeader(filePath)
  const signatures: Record<string, () => boolean> = {
    '.zip': () => header[0] === 0x50 && header[1] === 0x4b,
    '.pdf': () => header.subarray(0, 4).toString('ascii') === '%PDF',
    '.png': () => header.subarray(0, 8).equals(Buffer.from([0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a])),
    '.jpg': () => header[0] === 0xff && header[1] === 0xd8,
    '.jpeg': () => header[0] === 0xff && header[1] === 0xd8,
    '.txt': () => true,
  }
  const check = signatures[ext]
  if (!check || !check()) {
    try {
      unlinkSync(filePath)
    } catch {
      /* ignore */
    }
    throw new ApiError(400, 'That attachment does not match its file type.', 'invalid_file')
  }
}

export function removeFileQuietly(filePath?: string | null) {
  if (!filePath) return
  try {
    unlinkSync(filePath)
  } catch {
    /* ignore */
  }
}

export function relativeUploadPath(absolute: string): string {
  return path.relative(serverRoot, absolute).split(path.sep).join('/')
}
