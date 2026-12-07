// Reading a source image named by a bulk spreadsheet. The spreadsheet contains
// only a file name; the main process resolves it inside the folder chosen in
// Settings so a sheet cannot point at arbitrary files on the computer.
import { readFile, stat } from 'node:fs/promises'
import { isAbsolute, relative, resolve, sep } from 'node:path'
import { MAX_IMAGE_BYTES, imageSizeError, sniffImageMime } from '../shared/image-rules.js'

const IMAGE_EXTENSIONS = ['png', 'jpg', 'jpeg']

/**
 * Read an image from the configured bulk-image folder and return its bytes.
 */
export async function readBulkImage(fileName, directory) {
  const name = String(fileName ?? '').trim()
  const extension = name.toLowerCase().split('.').pop()
  if (!name || !IMAGE_EXTENSIONS.includes(extension)) {
    throw new Error('Only PNG or JPG images are supported.')
  }
  if (!directory) {
    throw new Error('No bulk product image folder is selected. Choose one in Settings.')
  }

  const folder = resolve(String(directory).trim())
  const absolute = resolve(folder, name)
  const relativePath = relative(folder, absolute)
  if (
    relativePath !== name ||
    relativePath === '..' ||
    relativePath.startsWith(`..${sep}`) ||
    isAbsolute(relativePath)
  ) {
    throw new Error('Product image must be a file name without folders.')
  }

  const info = await stat(absolute).catch(() => null)
  if (!info?.isFile()) {
    throw new Error(`Image file not found in the bulk images folder: ${name}`)
  }
  if (info.size > MAX_IMAGE_BYTES) throw new Error(imageSizeError(MAX_IMAGE_BYTES))

  const bytes = await readFile(absolute)
  if (!sniffImageMime(bytes)) throw new Error('Only PNG or JPG images are supported.')
  return new Uint8Array(bytes)
}
