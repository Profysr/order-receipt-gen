// The exported order preview is rendered at a fixed width in CSS pixels.
//
// Amazon's own order-details page is about 1600px wide. Below that the
// "Sales proceeds" sidebar (14.9% of the page) gets too narrow: "Payment
// methods: Standard" wraps onto two lines and the totals table pushes each
// value onto its own line. 1600px leaves the sidebar room for both.
export const PREVIEW_WIDTH = 1600

// Output pixels per CSS pixel. 2 keeps the exported image as sharp as the
// previous html-to-image export (pixelRatio: 2).
export const PREVIEW_SCALE = 2

// Electron's toJPEG() takes 0-100, not 0-1.
export const PREVIEW_JPEG_QUALITY = 92

/**
 * Geometry for capturing the preview at `scale` device pixels per CSS pixel.
 *
 * `capturePage()` returns the window's device pixels, so the window is sized
 * in CSS pixels and zoomed: the zoom keeps the layout at `cssWidth` CSS
 * pixels while the bitmap comes out at `cssWidth * scale` device pixels.
 */
export function captureGeometry({
  cssWidth,
  cssHeight,
  devicePixelRatio,
  scale = PREVIEW_SCALE
}) {
  const ratio = Number(devicePixelRatio) || 1
  const zoom = scale / ratio
  return {
    zoom,
    // The window is a little larger than the preview so a rounded pixel
    // never leaves a scrollbar or clips the edge.
    windowWidth: Math.ceil(cssWidth * zoom) + 2,
    windowHeight: Math.ceil(cssHeight * zoom) + 2,
    bitmapWidth: Math.round(cssWidth * scale),
    bitmapHeight: Math.round(cssHeight * scale)
  }
}
