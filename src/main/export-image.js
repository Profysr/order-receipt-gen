// Writing exported preview images to the folder the user picked.
// Separate from images.js: those are uploaded product images inside userData,
// exports go wherever the user chooses.
import { existsSync, writeFileSync } from 'node:fs'
import { join } from 'node:path'

// Windows-hostile characters and control codes never reach the filesystem.
function safeFileName(name) {
  const cleaned = String(name ?? '')
    .replace(/[\x00-\x1f<>:"/\\|?*]/g, '-')
    .trim()
  return cleaned || 'order-preview.png'
}

// Never overwrite: an existing file gets " (2)", " (3)", ... instead.
export function uniqueTargetPath(directory, name) {
  const safe = safeFileName(name)
  const dot = safe.lastIndexOf('.')
  const base = dot > 0 ? safe.slice(0, dot) : safe
  const ext = dot > 0 ? safe.slice(dot) : ''
  let target = join(directory, safe)
  for (let n = 2; existsSync(target); n += 1) {
    target = join(directory, `${base} (${n})${ext}`)
  }
  return target
}

export function writeExportedImage(directory, name, bytes) {
  const target = uniqueTargetPath(directory, name)
  writeFileSync(target, bytes)
  return target
}
