// Upload rules for product images. The renderer checks the file before it is
// sent; the main process checks the bytes again before anything is written.

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024
export const MAX_IMAGE_EDGE = 1000
export const ACCEPTED_IMAGE_TYPES = ['image/png', 'image/jpeg']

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
 * The message shown when a file is over the size limit.
 */
export function imageSizeError() {
  return `Image is larger than ${MAX_IMAGE_BYTES / 1024 / 1024} MB. You can resize it in an image editor or use a tool to compress the image.`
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
