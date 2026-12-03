// The exported order preview.
//
// The preview is rendered and photographed by the main process, in a hidden
// window of its own (see src/main/preview-capture.js). Chromium's own
// capturePage() is several times faster than html-to-image and runs off the
// app's UI thread, so the app stays responsive while a batch is written.

export function exportFileName(order) {
  const trackingId = String(order?.trackingId ?? '').trim()
  return `${trackingId || 'order-preview'}.jpg`
}

/**
 * Render the order preview and return it as a JPEG blob.
 *
 * `options.signal` stops the download: the capture is refused before it
 * starts, so an image that was already being written is still finished.
 */
export async function exportOrderImage(order, options = {}) {
  if (options.signal?.aborted) {
    throw new DOMException('The download was stopped.', 'AbortError')
  }
  const bytes = await window.orderApi.capturePreview(order)
  return new Blob([bytes], { type: 'image/jpeg' })
}
