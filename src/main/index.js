import { app, BrowserWindow, dialog, ipcMain, protocol, Tray, Menu, nativeImage } from 'electron'
import { join } from 'node:path'
import { existsSync, readdirSync } from 'node:fs'
import { resolveDataRoot, writeConfiguredRoot } from './data-location.js'
// electron-updater is CommonJS: the named `autoUpdater` export is not visible
// to ESM named imports, so it has to come off the default.
import updater from 'electron-updater'
import { createDatabaseStore, initializeUserData } from './database.js'
import { createImageStore } from './images.js'
import { readLocalImage } from './local-image.js'
import { createPreviewCapture } from './preview-capture.js'
import { writeExportedImage } from './export-image.js'
import { imageMimeType } from '../shared/image-rules.js'
import { computePayloadTotals } from '../shared/order.js'
import { buildTemplateBuffer, parseSpreadsheet } from './spreadsheet.js'

const { autoUpdater } = updater

let database
let images
let dataRoot
let defaultUserData
let mainWindow
let tray
// Set when the app is genuinely exiting (tray → Quit, smoke test), so the close handler keeps hiding the window instead of allowing the quit.
let isQuitting = false

// Renders the order previews in a hidden window and photographs them.
const previewCapture = createPreviewCapture({
  preloadPath: join(__dirname, '../preload/index.cjs'),
  pagePath: join(__dirname, '../renderer/preview.html'),
  rendererUrl: process.env.ELECTRON_RENDERER_URL
})

// Product images are served to the renderer over this scheme instead of
// file:// URLs, which the sandboxed window cannot load.
protocol.registerSchemesAsPrivileged([
  {
    scheme: 'amz-img',
    privileges: { standard: true, secure: true, supportFetchAPI: true, stream: true }
  }
])

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1200,
    height: 800,
    minWidth: 960,
    minHeight: 640,
    show: false,
    autoHideMenuBar: true,
    webPreferences: {
      preload: join(__dirname, '../preload/index.cjs'),
      contextIsolation: true,
      nodeIntegration: false,
      sandbox: true
    }
  })

  mainWindow.webContents.setWindowOpenHandler(() => ({ action: 'deny' }))
  mainWindow.webContents.on('will-navigate', (event) => event.preventDefault())
  mainWindow.once('ready-to-show', () => mainWindow.show())
  // Chromium remembers the zoom per origin. Clear it once the page is
  // loaded, so the app always opens at 1:1.
  mainWindow.webContents.on('did-finish-load', () =>
    mainWindow.webContents.setZoomFactor(1)
  )
  // Minimize behaves normally (window stays in the taskbar). Closing the
  // window hides it to the tray instead of quitting (exit from the tray menu).
  mainWindow.on('close', (event) => {
    if (isQuitting) return
    event.preventDefault()
    mainWindow.hide()
  })
  // The hidden preview window would keep the app alive after this one is closed, so it goes with it.
  mainWindow.on('closed', () => previewCapture.close())

  if (process.env.ELECTRON_RENDERER_URL) {
    mainWindow.loadURL(process.env.ELECTRON_RENDERER_URL)
  } else {
    mainWindow.loadFile(join(__dirname, '../renderer/index.html'))
  }

  // Headless verification of the full main → preload → renderer → SQLite path.
  if (process.env.AMZ_APP_SMOKE_TEST === '1') {
    mainWindow.webContents.once('did-finish-load', () => {
      mainWindow.webContents
        .executeJavaScript(`
          (async () => {
            const api = window.orderApi
            if (!api) return { ok: false, stage: 'preload', error: 'window.orderApi missing' }

            const bootstrap = await api.getBootstrap()

            // The real upload path: decode an image, draw it on a canvas and
            // encode it as WebP.
            const source = Uint8Array.from(
              atob(
                'iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAYAAAAfFcSJAAAADUlEQVR42mP8z8BQDwAEhQGAhKmMIQAAAABJRU5ErkJggg=='
              ),
              (character) => character.charCodeAt(0)
            )
            const bitmap = await createImageBitmap(
              new Blob([source], { type: 'image/png' })
            )
            const canvas = document.createElement('canvas')
            canvas.width = bitmap.width
            canvas.height = bitmap.height
            canvas.getContext('2d').drawImage(bitmap, 0, 0)
            const blob = await new Promise((resolve) =>
              canvas.toBlob(resolve, 'image/webp', 0.82)
            )
            const webpBytes = new Uint8Array(await blob.arrayBuffer())
            const uploaded = await api.saveImage(webpBytes)

            const saved = await api.saveOrder({
              order: {
                id: 'smoke-order-1',
                orderId: bootstrap.orderNumber,
                senderName: 'EPIC TRADINGS LLC',
                senderZip: '30253-5029',
                shippingDate: '2026-10-27',
                expectedDelivery: '2026-11-04',
                purchaseDate: '2026-10-26',
                customerName: 'Smoke Buyer',
                destStreet: 'Loon Lake',
                destState: 'WA',
                destZip: '99148-9625',
                shippingService: 'USPS Priority Mail',
                trackingId: '1Z9999999999999999',
                // The renderer sends a subtotal that does not match the line
                // items; the main process derives the real totals.
                subtotal: 6799,
                tax: 561,
                refund: 7360
              },
              items: [
                {
                  productName: 'Mouse',
                  asin: 'B0GGJHDKN2',
                  sku: 'VY-NQQG-83TI',
                  orderItemId: '173396920676201',
                  quantity: 2,
                  unitPrice: 2500,
                  productImage: uploaded.path
                }
              ]
            })

            const list = await api.listOrders({ page: 1, pageSize: 10 })
            const fetched = await api.getOrder('smoke-order-1')

            // The batch path: the bulk run is stored and can be read again.
            const batch = await api.createBatch({
              batchNumber: 'BATCH-SMOKE-1',
              orderIds: ['smoke-order-1']
            })
            const batches = await api.listBatches({ page: 1, pageSize: 10 })
            const fetchedBatch = await api.getBatch(batch.id)
            await api.updateBatchProgress({
              batchId: batch.id,
              status: 'completed',
              successfulExports: 1,
              failedExports: 0
            })
            const progressed = await api.getBatch(batch.id)
            await api.deleteBatch(batch.id)

            // The export path: read the stored bytes back over IPC.
            const reread = await api.readImage(uploaded.path)
            const deleted = await api.deleteOrder('smoke-order-1')
            const afterDelete = await api.listOrders({ page: 1, pageSize: 10 })

            // Excel round-trip: build the template, read it back.
            const template = await api.getSpreadsheetTemplate()
            const parsed = await api.parseSpreadsheet(template)

            // The export path: the preview is photographed in the hidden
            // window. The bitmap has to be the preview width (1600 CSS px)
            // times two, or the export loses its pixels.
            const previewBytes = await api.capturePreview({
              orderId: '111-123484-01221732',
              senderName: 'EPIC TRADINGS LLC',
              senderZip: '30253-5029',
              shippingDate: '2026-10-27',
              expectedDelivery: '2026-11-04',
              purchaseDate: '2026-10-26',
              customerName: 'Smoke Buyer',
              destStreet: 'Loon Lake',
              destState: 'WA',
              destZip: '99148-9625',
              shippingService: 'USPS Priority Mail',
              trackingId: '1Z9999999999999999',
              tax: '5.61',
              items: [
                {
                  productName: 'Mouse',
                  asin: 'B0GGJHDKN2',
                  sku: 'VY-NQQG-83TI',
                  orderItemId: '173396920676201',
                  quantity: 2,
                  unitPrice: '25.00',
                  productImage: uploaded.path,
                  transparency: true
                }
              ]
            })
            const preview = await createImageBitmap(
              new Blob([previewBytes], { type: 'image/jpeg' })
            )

            return {
              ok: true,
              bootstrap,
              savedOrderId: saved.order.order_id,
              savedSubtotal: saved.order.subtotal,
              savedRefund: saved.order.refund,
              savedImage: saved.order.items[0].product_image,
              uploadedPath: uploaded.path,
              webpEncoded: blob.type === 'image/webp',
              imageReadOk: reread.length === webpBytes.length && reread[0] === webpBytes[0],
              listCount: list.rows.length,
              total: list.total,
              fetchedCustomer: fetched.customer_name,
              fetchedItemUnitPrice: fetched.items[0].unit_price,
              batchTotal: batches.total,
              batchOrders: fetchedBatch.orders.length,
              batchStatus: progressed.status,
              deleted: deleted.deleted,
              afterDelete: afterDelete.total,
              templateHeaders: parsed.headers.length,
              templateRows: parsed.rows.length,
              previewWidth: preview.width,
              previewHeight: preview.height,
              screenScale: window.devicePixelRatio,
              exportApiReady:
                typeof api.exportImage === 'function' && typeof api.pickExportFolder === 'function'
            }          })()
        `)
        .then((result) => {
          const ok =
            result.ok &&
            result.savedOrderId === 'ORD-0001' &&
            // 2 × 2500 = 5000, plus 561 tax: the renderer sent 6799/7360.
            result.savedSubtotal === 5000 &&
            result.savedRefund === 5561 &&
            result.savedImage === result.uploadedPath &&
            result.webpEncoded === true &&
            result.imageReadOk === true &&
            result.fetchedCustomer === 'Smoke Buyer' &&
            result.fetchedItemUnitPrice === 2500 &&
            result.batchTotal >= 1 &&
            result.batchOrders === 1 &&
            result.batchStatus === 'completed' &&
            result.deleted === true &&
            result.afterDelete === result.total - 1 &&
            result.templateHeaders === 20 &&
            result.templateRows === 0 &&
            // The preview at the screen's own scale: 1600 CSS px wide.
            result.previewWidth === Math.round(1600 * result.screenScale) &&
            result.previewHeight > 0 &&
            result.exportApiReady === true
          console.log(ok ? 'SMOKE_TEST_OK' : 'SMOKE_TEST_FAIL', JSON.stringify(result))
        })
        .catch((error) => console.log('SMOKE_TEST_FAIL', error.message))
        .finally(() => {
          isQuitting = true
          app.quit()
        })
    })
  }
}

function showMainWindow() {
  if (!mainWindow || mainWindow.isDestroyed()) {
    createWindow()
    return
  }
  if (mainWindow.isMinimized()) mainWindow.restore()
  mainWindow.show()
  mainWindow.focus()
}

// Tray icon so the app keeps running in the background after the window is minimized or closed. Tray → Quit is the only way to exit for good.
function createTray() {
  // icon.ico lives next to the app source in dev, and at the resources root once packaged by electron-builder.
  const iconPath =
    existsSync(join(__dirname, '../../resources/icon.ico'))
      ? join(__dirname, '../../resources/icon.ico')
      : join(__dirname, '../../../icon.ico')
  const icon = nativeImage.createFromPath(iconPath)
  tray = new Tray(icon)
  tray.setToolTip('Amz Order Preview')
  const contextMenu = Menu.buildFromTemplate([
    { label: 'Show Amz Order Preview', click: showMainWindow },
    { label: 'Quit', click: () => { isQuitting = true; app.quit() } }
  ])
  tray.setContextMenu(contextMenu)
  tray.on('double-click', showMainWindow)
}

function registerImageProtocol() {
  protocol.handle('amz-img', (request) => {
    const { pathname } = new URL(request.url)
    const relativePath = decodeURIComponent(pathname).replace(/^\/+/, '')
    const data = images.read(relativePath)
    if (!data) return new Response('Not found', { status: 404 })
    return new Response(data, {
      headers: {
        'Content-Type': imageMimeType(relativePath)
      }
    })
  })
}

// The folder the exported previews are written to. Picked once for a batch; the renderer passes the directory back for the remaining files.
async function pickExportFolder() {
  const picked = await dialog.showOpenDialog({
    properties: ['openDirectory', 'createDirectory'],
    title: 'Choose a folder for the exported images'
  })
  if (picked.canceled || !picked.filePaths[0]) return null
  return picked.filePaths[0]
}

// electron-updater lives entirely in main: the renderer only invokes actions and listens for status pushes. autoDownload is off so the user decides when a build is pulled, never the app on its own.
function registerUpdateHandlers(win) {
  autoUpdater.autoDownload = false
  autoUpdater.autoInstallOnAppQuit = false

  const send = (payload) => {
    if (!win.isDestroyed()) win.webContents.send('updates:install', payload)
  }

  autoUpdater.on('checking-for-update', () => send({ status: 'checking' }))
  autoUpdater.on('update-available', (info) =>
    send({ status: 'available', version: info.version })
  )
  autoUpdater.on('update-not-available', (info) =>
    send({ status: 'none', version: info.version })
  )
  autoUpdater.on('download-progress', (progress) =>
    send({ status: 'downloading', progress: progress.percent })
  )
  autoUpdater.on('update-downloaded', (info) =>
    send({ status: 'downloaded', version: info.version })
  )
  // Failures are emitted before the invoke promise rejects, so the UI hears about them either way — including an install that fails after quit.
  autoUpdater.on('error', (error) => send({ status: 'error', error: error.message }))

  ipcMain.handle('updates:check', async () => {
    // null means the updater never ran (dev build, no packaged update config).
    const result = await autoUpdater.checkForUpdates()
    return {
      active: result != null,
      version: result?.updateInfo?.version ?? app.getVersion()
    }
  })

  ipcMain.handle('updates:download-and-install', async () => {
    const paths = await autoUpdater.downloadUpdate()
    return { downloaded: paths }
  })

  ipcMain.handle('updates:install-now', async () => {
    autoUpdater.quitAndInstall()
    return {}
  })
}

// True when the current data folder already holds orders or images, so
// switching folders would leave that data behind in the current folder.
function hasData() {
  try {
    if (database && database.listOrders({ page: 1, pageSize: 1 }).total > 0) return true
  } catch {
    // database not ready yet
  }
  try {
    const imagesDir = join(dataRoot, 'images')
    if (dataRoot && existsSync(imagesDir) && readdirSync(imagesDir).length > 0) return true
  } catch {
    // images folder missing or unreadable — no image data
  }
  return false
}

function registerIpcHandlers() {
  ipcMain.handle('order:bootstrap', async () => ({ orderNumber: database.nextOrderNumber() }))

  ipcMain.handle('order:list', (_event, options) => database.listOrders(options))

  // Bulk import: spreadsheet template + .xlsx parsing.
  ipcMain.handle('spreadsheet:template', () => buildTemplateBuffer())
  ipcMain.handle('spreadsheet:parse', (_event, payload) => parseSpreadsheet(payload?.buffer))
  ipcMain.handle('order:get', (_event, id) => database.getOrder(id))
  ipcMain.handle('order:delete', (_event, id) => {
    const paths = database.getItemImagePaths(id)
    const deleted = database.deleteOrder(id)
    if (deleted) images.removeMany(paths)
    return { deleted }
  })

  // Store an uploaded image and return the path the database keeps.
  ipcMain.handle('image:save', (_event, bytes) => images.save(bytes))

  // Export reads image bytes over IPC: Chromium refuses CORS for the amz-img
  // scheme, so the renderer cannot fetch() those URLs for the canvas.
  ipcMain.handle('image:read', (_event, path) => {
    const data = images.read(path)
    if (!data) throw new Error('The image file could not be found.')
    return data
  })

  // A product image named in a bulk spreadsheet: the renderer cannot read the
  // disk itself, so the main process hands over the bytes.
  ipcMain.handle('image:read-local', (_event, path) => readLocalImage(path))

  // The folder for a batch of exported previews. It is picked before the export starts, so the progress can begin right after the user chose it.
  ipcMain.handle('image:pick-folder', async () => {
    const directory = await pickExportFolder()
    return directory ? { canceled: false, directory } : { canceled: true }
  })

  // Exported preview image: the folder is picked on the first file and the renderer passes it back, so a batch shows the dialog only once.
  ipcMain.handle('image:export', async (_event, payload) => {
    const bytes = payload?.bytes
    if (!bytes?.length) throw new Error('Nothing to export.')
    const name = String(payload?.name || 'order-preview.jpg')

    let directory = payload?.directory
    if (!directory) {
      directory = await pickExportFolder()
      if (!directory) return { canceled: true }
    }

    const path = writeExportedImage(directory, name, Buffer.from(bytes))
    return { path, directory }
  })

  // Renders the preview in the hidden preview window and returns the JPEG.
  ipcMain.handle('preview:capture', (_event, order) => previewCapture.capture(order))

  ipcMain.handle('order:save', async (_event, payload) => {
    const previous = payload?.order?.id ? database.getItemImagePaths(payload.order.id) : []
    // The renderer is not trusted with the money: the totals are derived here
    // from the line items that are about to be stored.
    const totals = computePayloadTotals(payload?.order, payload?.items)
    const saved = database.saveOrder({ ...payload.order, ...totals }, payload.items)
    // Images the order no longer refers to (removed or replaced) are deleted.
    const current = database.getItemImagePaths(saved.id)
    images.removeMany(previous.filter((path) => !current.includes(path)))
    return { order: database.getOrder(saved.id) }
  })

  // Export batches: one per download run of the bulk screen. The batch links the orders it wrote, so the previews can be written again from history.
  ipcMain.handle('batch:create', (_event, payload) =>
    database.createBatch(payload?.batchNumber, payload?.orderIds)
  )

  ipcMain.handle('batch:link-orders', (_event, payload) =>
    database.linkBatchOrders(payload?.batchId, payload?.orderIds)
  )

  ipcMain.handle('batch:list', (_event, options) => database.listBatches(options))

  ipcMain.handle('batch:get', (_event, batchId) => database.getBatch(batchId))

  ipcMain.handle('batch:update-progress', (_event, payload) =>
    database.updateBatchProgress(
      payload?.batchId,
      payload?.status,
      payload?.successfulExports,
      payload?.failedExports
    )
  )

  ipcMain.handle('batch:delete', (_event, batchId) => database.deleteBatch(batchId))

  // Reports where data lives and whether the current folder already holds data.
  ipcMain.handle('data:info', () => ({
    currentRoot: dataRoot,
    defaultRoot: defaultUserData,
    hasData: hasData()
  }))

  // Lets the user pick a new data folder. When the app already holds orders
  // or images, switching folders leaves that data behind, so the user is
  // warned and must confirm before the app restarts with the new path.
  ipcMain.handle('data:choose-folder', async () => {
    const picked = await dialog.showOpenDialog({
      properties: ['openDirectory', 'createDirectory'],
      title: 'Choose the folder where order data and images are stored'
    })
    if (picked.canceled || !picked.filePaths[0]) return { canceled: true }
    const chosen = picked.filePaths[0]
    // Staying put: nothing to migrate and no restart needed.
    if (chosen === dataRoot) return { canceled: false }
    // Warn when the app already holds data: the existing orders and images
    // stay in the current folder and are not moved automatically.
    if (hasData()) {
      const { response } = await dialog.showMessageBox({
        type: 'warning',
        title: 'Changing the data folder',
        message: 'Your orders and images are stored in the current folder.',
        detail: `Switching to "${chosen}" starts the app with an empty database and image folder. Your existing data stays in "${dataRoot}" and is not moved automatically.`,
        buttons: ['Cancel', 'Continue and restart'],
        defaultId: 0,
        cancelId: 0
      })
      if (response !== 1) return { canceled: true }
    }
    writeConfiguredRoot(defaultUserData, chosen)
    app.relaunch()
    app.exit(0)
    return { restarting: true }
  })
}

// One instance at a time. A second instance would run the orphan sweep against the same database and delete images the first one is still using.
const isSmokeTest = process.env.AMZ_APP_SMOKE_TEST === '1'
const gotTheLock = isSmokeTest || app.requestSingleInstanceLock()

if (!gotTheLock) {
  app.quit()
} else {
  // The app is already running: show its window instead of starting a second copy of everything.
  app.on('second-instance', () => {
    if (!mainWindow || mainWindow.isDestroyed()) return
    showMainWindow()
  })

  app
    .whenReady()
    .then(() => {
      app.setAppUserModelId('com.amazonpreview.desktop')
      defaultUserData = app.getPath('userData')
      dataRoot = resolveDataRoot(defaultUserData)
      const paths = initializeUserData(dataRoot)
      database = createDatabaseStore(paths.database)
      images = createImageStore(paths.root)
      registerIpcHandlers()
      registerImageProtocol()
      // Delete files no order refers to any more (failed saves, replaced images).
      images.sweep(database.listImagePaths())
      createWindow()
      createTray()
      registerUpdateHandlers(mainWindow)

      app.on('activate', () => {
        if (BrowserWindow.getAllWindows().length === 0) createWindow()
      })
    })
    .catch((error) => {
      console.error('APP_START_FAILED', error)
      app.quit()
    })
}

// Keep running in the background (tray) when the last window is closed.Exit from the tray menu → Quit instead.
app.on('window-all-closed', () => {})

app.on('will-quit', () => {
  previewCapture.close()
  database?.close()
})
