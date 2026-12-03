// Upload rules for product images. The renderer checks the file before it is
// sent; the main process checks the bytes again before anything is written.

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_STORED_IMAGE_BYTES = 2 * 1024 * 1024
export const MAX_IMAGE_EDGE = 1000
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg']

// Every stored image is a WebP, whatever the user picked.
export const WEBP_MIME = 'image/webp'

const MIME_BY_EXTENSION = {
  webp: WEBP_MIME,
  png: 'image/png',
  jpg: 'image/jpeg',
  jpeg: 'image/jpeg'
}

export function imageMimeType(path) {
  const extension = String(path ?? '').toLowerCase().split('.').pop()
  return MIME_BY_EXTENSION[extension] ?? 'application/octet-stream'
}

/**
 * Detect the image type from its magic bytes. The browser-reported MIME type
 * and the file extension are not trustworthy.
 */
export function sniffImageMime(bytes) {
  if (!bytes || bytes.length < 4) return null
  if (bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47) {
    return 'image/png'
  }
  if (bytes[0] === 0xff && bytes[1] === 0xd8 && bytes[2] === 0xff) {
    return 'image/jpeg'
  }
  return null
}

/**
 * WebP files start with "RIFF" and carry "WEBP" at offset 8.
 */
export function isWebp(bytes) {
  if (!bytes || bytes.length < 12) return false
  return (
    bytes[0] === 0x52 &&
    bytes[1] === 0x49 &&
    bytes[2] === 0x46 &&
    bytes[3] === 0x46 &&
    bytes[8] === 0x57 &&
    bytes[9] === 0x45 &&
    bytes[10] === 0x42 &&
    bytes[11] === 0x50
  )
}

/**
 * The message shown when a file is over the size limit.
 */
export function imageSizeError(limit = MAX_IMAGE_BYTES) {
  return `Image is larger than ${limit / 1024 / 1024} MB. You can resize it in an image editor or use a tool to compress the image.`
}

/**
 * Check a picked file in the renderer. Returns an error message, or null when
 * the file may be sent to the main process.
 */
export function checkImageFile(file) {
  if (!file) return 'No image selected.'
  if (file.size > MAX_IMAGE_BYTES) {
    return imageSizeError()
  }
  const type = String(file.type || '').toLowerCase()
  if (type && !ACCEPTED_IMAGE_TYPES.includes(type)) {
    return 'Only PNG or JPG images are supported.'
  }
  return null
}
