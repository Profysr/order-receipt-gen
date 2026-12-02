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
}

function registerIpcHandlers() {
  ipcMain.handle('app:info', () => ({
    version: app.getVersion(),
    platform: process.platform
  }))

  ipcMain.handle('order:bootstrap', async () => ({ orderNumber: database.nextOrderNumber() }))

  ipcMain.handle('order:list', (_event, options) => database.listOrders(options))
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
