import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'node:path'
import { createDatabaseStore, initializeUserData } from './database.js'
import { buildTemplateBuffer, parseSpreadsheet } from './spreadsheet.js'

let database
let mainWindow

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
                  productImage: 'data:image/png;base64,AAA'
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
            result.savedImage === 'data:image/png;base64,AAA' &&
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
  ipcMain.handle('order:delete', (_event, id) => ({ deleted: database.deleteOrder(id) }))

  ipcMain.handle('order:save', async (_event, payload) => {
    const saved = database.saveOrder(payload.order, payload.items)
    return { order: database.getOrder(saved.id) }
  })
}

app
  .whenReady()
  .then(() => {
    app.setAppUserModelId('com.amazonpreview.desktop')
    const paths = initializeUserData(app.getPath('userData'))
    database = createDatabaseStore(paths.database)
    registerIpcHandlers()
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
