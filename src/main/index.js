import { app, BrowserWindow, ipcMain } from 'electron'
import { join } from 'node:path'
import { createDatabaseStore, initializeUserData } from './database.js'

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
                orderNumber: bootstrap.orderNumber,
                trackingNumber: '1Z9999999999999999',
                orderDate: '2026-12-02',
                buyerName: 'Smoke Buyer',
                shippingAddress: '123 Main St',
                paymentMethod: 'Credit card',
                itemsTotal: 6799,
                tax: 561,
                grandTotal: 7360
              },
              items: [
                { product: 'Mouse', quantity: 2, price: 2500, productImage: 'data:image/png;base64,AAA' }
              ]
            })

            const rows = await api.listOrders({ page: 1, pageSize: 10 })
            const count = await api.countOrders()
            const fetched = await api.getOrder('smoke-order-1')
            const deleted = await api.deleteOrder('smoke-order-1')
            const afterDelete = await api.countOrders()

            return {
              ok: true,
              bootstrap,
              savedOrderNumber: saved.order.order_number,
              savedItemsTotal: saved.order.items_total,
              savedImage: saved.order.items[0].product_image,
              listCount: rows.length,
              total: count,
              fetchedBuyer: fetched.buyer_name,
              fetchedItemPrice: fetched.items[0].price,
              deleted: deleted.deleted,
              afterDelete
            }
          })()
        `)
        .then((result) => {
          const ok =
            result.ok &&
            result.savedOrderNumber === 'ORD-0001' &&
            result.savedItemsTotal === 6799 &&
            result.savedImage === 'data:image/png;base64,AAA' &&
            result.fetchedBuyer === 'Smoke Buyer' &&
            result.fetchedItemPrice === 2500 &&
            result.deleted === true &&
            result.afterDelete === result.total - 1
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
  ipcMain.handle('order:count', () => database.countOrders())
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
