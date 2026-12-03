// Renders the order preview in a hidden window and captures it with
// Chromium's own capturePage().
//
// html-to-image rebuilt the page as an SVG <foreignObject> and rasterised
// that, which costs about a second per preview and runs on the app's UI
// thread. capturePage() photographs what the browser already painted: it is
// roughly five times faster and the app stays responsive while a batch runs.
import { BrowserWindow } from 'electron'
import {
  PREVIEW_JPEG_QUALITY,
  PREVIEW_WIDTH,
  captureGeometry
} from '../shared/preview.js'

const RENDER_CHANNEL = 'preview:render'
const READY_CHANNEL = 'preview:ready'

// Chromium cannot photograph a surface taller than this.
const MAX_BITMAP_HEIGHT = 16384

const delay = (ms) => new Promise((resolve) => setTimeout(resolve, ms))

// A preview that never reports back must not hang the export forever.
function withTimeout(promise, ms, message) {
  let timer
  const timeout = new Promise((_resolve, reject) => {
    timer = setTimeout(() => reject(new Error(message)), ms)
  })
  return Promise.race([promise, timeout]).finally(() => clearTimeout(timer))
}

export function createPreviewCapture({ preloadPath, pagePath, rendererUrl }) {
  let previewWindow = null
  let pending = null
  let requestId = 0
  // The window renders one preview at a time, so the captures queue up.
  let queue = Promise.resolve()

  function failPending(error) {
    if (!pending) return
    const { reject } = pending
    pending = null
    reject(error)
  }

  function createWindow() {
    const window = new BrowserWindow({
      show: false,
      width: PREVIEW_WIDTH,
      height: 600,
      skipTaskbar: true,
      webPreferences: {
        preload: preloadPath,
        contextIsolation: true,
        nodeIntegration: false,
        sandbox: true,
        // A hidden window has to keep painting, or the capture would be stale.
        backgroundThrottling: false
      }
    })

    window.webContents.on('ipc-message', (_event, channel, payload) => {
      if (channel !== READY_CHANNEL) return
      if (!pending || pending.id !== payload?.id) return
      const { resolve, reject } = pending
      pending = null
      if (payload.error) reject(new Error(payload.error))
      else resolve(payload)
    })

    window.webContents.on('render-process-gone', () => {
      failPending(new Error('The preview window stopped working.'))
      previewWindow = null
    })

    if (rendererUrl) window.loadURL(`${rendererUrl}/preview.html`)
    else window.loadFile(pagePath)

    return window
  }

  /**
   * Wait until the renderer has laid the new size out and painted it.
   */
  async function waitForPaint(window) {
    await window.webContents
      .executeJavaScript(
        `new Promise((resolve) => {
           requestAnimationFrame(() => requestAnimationFrame(() => resolve(1)))
           setTimeout(() => resolve(0), 500)
         })`
      )
      .catch(() => {})
  }

  /**
   * Wait until the viewport is wide and tall enough to hold the preview.
   */
  async function waitForViewport(window, cssWidth, cssHeight) {
    for (let attempt = 0; attempt < 40; attempt += 1) {
      const size = await window.webContents
        .executeJavaScript('({ width: window.innerWidth, height: window.innerHeight })')
        .catch(() => null)
      if (size && size.width >= cssWidth && size.height >= cssHeight) return
      await delay(25)
    }
    throw new Error('The preview window could not be sized to fit the preview.')
  }

  async function captureNow(order) {
    const window = await ensureWindow()

    const id = ++requestId
    const rendered = new Promise((resolve, reject) => {
      pending = { id, resolve, reject }
    })
    window.webContents.send(RENDER_CHANNEL, { id, order })

    const info = await withTimeout(
      rendered,
      30000,
      'The preview could not be rendered.'
    )

    const cssWidth = info.width || PREVIEW_WIDTH
    const cssHeight = info.height
    const geometry = captureGeometry({
      cssWidth,
      cssHeight,
      devicePixelRatio: info.devicePixelRatio
    })
    if (geometry.bitmapHeight > MAX_BITMAP_HEIGHT) {
      throw new Error('This order preview is too tall to export.')
    }
    window.setContentSize(geometry.windowWidth, geometry.windowHeight)
    await waitForViewport(window, cssWidth, cssHeight)
    await waitForPaint(window)

    const image = await window.webContents.capturePage()
    // The window is a little larger than the preview, so the extra pixels are cut off: the exported image is exactly the preview.
    const cropped = image.crop({
      x: 0,
      y: 0,
      width: geometry.bitmapWidth,
      height: geometry.bitmapHeight
    })
    return cropped.toJPEG(PREVIEW_JPEG_QUALITY)
  }

  async function ensureWindow() {
    if (previewWindow && !previewWindow.isDestroyed()) return previewWindow
    previewWindow = createWindow()
    const loaded = new Promise((resolve, reject) => {
      previewWindow.webContents.once('did-finish-load', resolve)
      previewWindow.webContents.once('did-fail-load', (_event, code, description) =>
        reject(new Error(description || `The preview page failed to load (${code}).`))
      )
    })
    await withTimeout(loaded, 30000, 'The preview page did not load.')
    // Chromium remembers the zoom per origin, and this window shares its origin with the app window: a zoom here would zoom the app as well. The reset has to happen after the load, and it clears the remembered value for the next start.
    previewWindow.webContents.setZoomFactor(1)
    await waitForPaint(previewWindow)
    return previewWindow
  }

  /**
   * Capture one order preview and return the JPEG bytes.
   */
  function capture(order) {
    const run = queue.then(() => captureNow(order))
    // A failed capture must not break the queue for the next one.
    queue = run.then(
      () => undefined,
      () => undefined
    )
    return run
  }

  function close() {
    // A capture that is still running must not wait for a window that is gone.
    failPending(new Error('The preview window was closed.'))
    if (previewWindow && !previewWindow.isDestroyed()) previewWindow.destroy()
    previewWindow = null
  }

  return { capture, close }
}
