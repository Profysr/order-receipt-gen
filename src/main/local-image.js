// Reading a product image that a bulk spreadsheet points at. The path comes
// from the user's own sheet, but only image files are read and the bytes are
// checked before they are used.
import { readFile, stat } from 'node:fs/promises'
import { resolve } from 'node:path'
import { MAX_IMAGE_BYTES, imageSizeError, sniffImageMime } from '../shared/image-rules.js'

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg']

/**
 * Read an image file from disk and return its bytes.
 */
export async function readLocalImage(filePath) {
  const text = String(filePath ?? '').trim()
  const extension = text.toLowerCase().split('.').pop()
  if (!text || !IMAGE_EXTENSIONS.includes(extension)) {
    throw new Error('Only PNG or JPG images are supported.')
  }

  const absolute = resolve(text)
  const info = await stat(absolute).catch(() => null)
  if (!info?.isFile()) throw new Error(`Image file not found: ${text}`)
  if (info.size > MAX_IMAGE_BYTES) throw new Error(imageSizeError(MAX_IMAGE_BYTES))

  const bytes = await readFile(absolute)
  if (!sniffImageMime(bytes)) throw new Error('Only PNG or JPG images are supported.')
  return new Uint8Array(bytes)
}
