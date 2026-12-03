// Product images are stored as files in the app's userData folder; the database
// only keeps the relative path (e.g. "images/<uuid>.webp"). Every file is a
// WebP — the renderer converts the picked image before it is sent.
import { existsSync, mkdirSync, readdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { join, resolve, sep } from 'node:path'
import { randomUUID } from 'node:crypto'
import {
  MAX_STORED_IMAGE_BYTES,
  WEBP_MIME,
  imageSizeError,
  isWebp
} from '../shared/image-rules.js'

const IMAGE_DIR = 'images'

export function createImageStore(rootDir) {
  const directory = join(rootDir, IMAGE_DIR)
  mkdirSync(directory, { recursive: true })

  // Only files inside the image folder are reachable; the path comes from the
  // database and must never escape it.
  function resolveFile(relativePath) {
    const text = String(relativePath ?? '').replace(/\\/g, '/')
    if (!text.startsWith(`${IMAGE_DIR}/`)) return null
    const absolute = resolve(rootDir, text)
    if (!absolute.startsWith(resolve(directory) + sep)) return null
    return absolute
  }

  function remove(relativePath) {
    const absolute = resolveFile(relativePath)
    if (!absolute || !existsSync(absolute)) return false
    rmSync(absolute, { force: true })
    return true
  }

  return {
    /**
     * Store an encoded image and return its relative path.
     */
    save(bytes) {
      const buffer = Buffer.from(bytes)
      if (!isWebp(buffer)) {
        throw new Error('The image could not be read.')
      }
      if (buffer.length > MAX_STORED_IMAGE_BYTES) {
        throw new Error(imageSizeError(MAX_STORED_IMAGE_BYTES))
      }

      const path = `${IMAGE_DIR}/${randomUUID()}.webp`
      writeFileSync(resolve(rootDir, path), buffer)
      return { path, mime: WEBP_MIME }
    },

    read(relativePath) {
      const absolute = resolveFile(relativePath)
      if (!absolute || !existsSync(absolute)) return null
      return readFileSync(absolute)
    },

    remove,

    removeMany(paths) {
      ;(paths || []).forEach((path) => remove(path))
    },

    /**
     * Delete files no order refers to any more (failed saves, replaced images).
     */
    sweep(referenced) {
      const keep = new Set(referenced || [])
      readdirSync(directory, { withFileTypes: true }).forEach((entry) => {
        if (!entry.isFile()) return
        const path = `${IMAGE_DIR}/${entry.name}`
        if (!keep.has(path)) rmSync(join(directory, entry.name), { force: true })
      })
    }
  }
}
