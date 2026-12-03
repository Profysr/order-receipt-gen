// The exported order preview is rendered at a fixed width in CSS pixels.
// Amazon's own order-details page is about 1600px wide. Below that the "Sales proceeds" sidebar (14.9% of the page) gets too narrow: "Payment methods: Standard" wraps onto two lines and the totals table pushes each value onto its own line. 1600px leaves the sidebar room for both.
export const PREVIEW_WIDTH = 1600

// Electron's toJPEG() takes 0-100, not 0-1.
export const PREVIEW_JPEG_QUALITY = 92

/**
 * Geometry for capturing the preview at the screen's own scale.
 *
 * The window is sized in CSS pixels, so the preview lays out exactly as it
 * does on screen. capturePage() then returns the window's device pixels:
 * the exported image is the preview at the display's scale, with no extra
 * zoom and nothing rescaled.
 */
export function captureGeometry({
  cssWidth,
  cssHeight,
  devicePixelRatio
}) {
  const ratio = Number(devicePixelRatio) || 1
  return {
    // The window is a little larger than the preview so a rounded pixel never leaves a scrollbar or clips the edge.
    windowWidth: Math.ceil(cssWidth) + 2,
    windowHeight: Math.ceil(cssHeight) + 2,
    bitmapWidth: Math.round(cssWidth * ratio),
    bitmapHeight: Math.round(cssHeight * ratio)
  }
}
