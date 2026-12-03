import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { toCanvas } from 'html-to-image'
import OrderPreview from './OrderPreview.jsx'
import { PREVIEW_WIDTH } from '../../../shared/preview.js'

// Fixed width so the output size never depends on the window or display;
// the preview's own min-width is 998px.
const EXPORT_WIDTH = PREVIEW_WIDTH
// canvas quality is 0-1 (not Electron's 0-100).
const JPEG_QUALITY = 0.92

export function exportFileName(order) {
  const trackingId = String(order?.trackingId ?? '').trim()
  return `${trackingId || 'order-preview'}.jpg`
}

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('The image could not be read.'))
    reader.readAsDataURL(blob)
  })
}

// Chromium refuses CORS for custom schemes, so html-to-image's fetch() of an
// amz-img:// src fails before the request is made and the photo would drop
// out of the export (the library silently substitutes an empty string).
// Read the bytes over IPC and swap in a data: URI, which the library skips.
async function inlineProductImages(host) {
  const imgs = [...host.querySelectorAll('img')].filter((img) =>
    img.src.startsWith('amz-img://')
  )
  await Promise.all(
    imgs.map(async (img) => {
      try {
        const path = decodeURIComponent(new URL(img.src).pathname).replace(/^\/+/, '')
        const bytes = await window.orderApi.readImage(path)
        // Every stored image is WebP (enforced by the main process).
        img.src = await blobToDataUrl(new Blob([bytes], { type: 'image/webp' }))
        await img.decode()
      } catch {
        // Same as on screen: a missing file just shows a broken image.
      }
    })
  )
}

/**
 * Capture the complete OrderPreview as a JPEG blob at 2x.
 * Renders a laid-out off-screen copy so the on-screen tabs/modal are untouched.
 *
 * `options.signal` stops the download: the capture is refused before it
 * starts, so an image that was already being written is still finished.
 */
export async function exportOrderImage(order, options = {}) {
  if (options.signal?.aborted) {
    throw new DOMException('The download was stopped.', 'AbortError')
  }
  const host = document.createElement('div')
  // Off-screen but laid out: display:none would capture at zero size.
  host.style.cssText = `position:fixed; left:-10000px; top:0; width:${EXPORT_WIDTH}px;`
  document.body.appendChild(host)
  const root = createRoot(host)
  try {
    flushSync(() => root.render(<OrderPreview order={order} />))
    await document.fonts.ready
    await inlineProductImages(host)
    await Promise.all(
      [...host.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))
    )
    const canvas = await toCanvas(host.firstElementChild, {
      pixelRatio: 2,
      // JPEG has no alpha; keeps the page white instead of black.
      backgroundColor: '#ffffff'
    })
    // html-to-image's own toBlob ignores type/quality (v1.11.13), encode here.
    const blob = await new Promise((resolve) =>
      canvas.toBlob(resolve, 'image/jpeg', JPEG_QUALITY)
    )
    if (!blob) throw new Error('The image could not be encoded.')
    return blob
  } finally {
    root.unmount()
    host.remove()
  }
}
