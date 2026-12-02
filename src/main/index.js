import { app, BrowserWindow, ipcMain, protocol } from 'electron'
import { join } from 'node:path'
import { createDatabaseStore, initializeUserData } from './database.js'
import { createImageStore } from './images.js'
import { imageMimeType } from '../shared/image-rules.js'
import { buildTemplateBuffer, parseSpreadsheet } from './spreadsheet.js'

let database
let images
let mainWindow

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
            const uploaded = await api.saveImage(new Uint8Array(await blob.arrayBuffer()))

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
            const deleted = await api.deleteOrder('smoke-order-1')
            const afterDelete = await api.listOrders({ page: 1, pageSize: 10 })

            // Excel round-trip: build the template, read it back.
            const template = await api.getSpreadsheetTemplate()
            const parsed = await api.parseSpreadsheet(template)

            return {
              ok: true,
              bootstrap,
              savedOrderId: saved.order.order_id,
              savedSubtotal: saved.order.subtotal,
              savedImage: saved.order.items[0].product_image,
              uploadedPath: uploaded.path,
              webpEncoded: blob.type === 'image/webp',
              listCount: list.rows.length,
              total: list.total,
              fetchedCustomer: fetched.customer_name,
              fetchedItemUnitPrice: fetched.items[0].unit_price,
              deleted: deleted.deleted,
              afterDelete: afterDelete.total,
              templateHeaders: parsed.headers.length,
              templateRows: parsed.rows.length
            }
          })()
        `)
        .then((result) => {
          const ok =
            result.ok &&
            result.savedOrderId === 'ORD-0001' &&
            result.savedSubtotal === 6799 &&
            result.savedImage === result.uploadedPath &&
            result.webpEncoded === true &&
            result.fetchedCustomer === 'Smoke Buyer' &&
            result.fetchedItemUnitPrice === 2500 &&
            result.deleted === true &&
            result.afterDelete === result.total - 1 &&
            result.templateHeaders === 19 &&
            result.templateRows === 1
          console.log(ok ? 'SMOKE_TEST_OK' : 'SMOKE_TEST_FAIL', JSON.stringify(result))
        })
        .catch((error) => console.log('SMOKE_TEST_FAIL', error.message))
        .finally(() => app.quit())
    })
  }
}

function registerImageProtocol() {
  protocol.handle('amz-img', (request) => {
    const { pathname } = new URL(request.url)
    const relativePath = decodeURIComponent(pathname).replace(/^\/+/, '')
    const data = images.read(relativePath)
    if (!data) return new Response('Not found', { status: 404 })
    return new Response(data, {
      headers: {
        'Content-Type': imageMimeType(relativePath),
        // The preview export draws these images on a canvas.
        'Access-Control-Allow-Origin': '*'
      }
    })
  })
}

function registerIpcHandlers() {
  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    platform: process.platform
  }))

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

  ipcMain.handle('order:save', async (_event, payload) => {
    const previous = payload?.order?.id ? database.getItemImagePaths(payload.order.id) : []
    const saved = database.saveOrder(payload.order, payload.items)
    // Images the order no longer refers to (removed or replaced) are deleted.
    const current = database.getItemImagePaths(saved.id)
    images.removeMany(previous.filter((path) => !current.includes(path)))
    return { order: database.getOrder(saved.id) }
  })
}

app
  .whenReady()
  .then(() => {
    app.setAppUserModelId('com.amazonpreview.desktop')
    const paths = initializeUserData(app.getPath('userData'))
    database = createDatabaseStore(paths.database)
    images = createImageStore(paths.root)
    registerIpcHandlers()
    registerImageProtocol()
    // Delete files no order refers to any more (failed saves, replaced images).
    images.sweep(database.listImagePaths())
    createWindow()

    app.on('activate', () => {
      if (BrowserWindow.getAllWindows().length === 0) createWindow()
    })
  })
  .catch((error) => {
    console.error('APP_START_FAILED', error)
    app.quit()
  })

app.on('window-all-closed', () => {
  if (process.platform !== 'darwin') app.quit()
})

app.on('will-quit', () => {
  database?.close()
})
