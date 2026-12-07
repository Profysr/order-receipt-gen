import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('orderApi', {
  getBootstrap: () => ipcRenderer.invoke('order:bootstrap'),
  listOrders: (options) => ipcRenderer.invoke('order:list', options),
  getOrder: (id) => ipcRenderer.invoke('order:get', id),
  deleteOrder: (id) => ipcRenderer.invoke('order:delete', id),
  saveOrder: (payload) => ipcRenderer.invoke('order:save', payload),
  saveImage: (bytes) => ipcRenderer.invoke('image:save', bytes),
  readImage: (path) => ipcRenderer.invoke('image:read', path),
  // Reads a bulk product-image file name from the folder chosen in Settings.
  readBulkImage: (fileName) => ipcRenderer.invoke('image:read-bulk', fileName),
  // Chooses and remembers the folder containing bulk product images.
  bulkImagesChooseFolder: () => ipcRenderer.invoke('bulk-images:choose-folder'),
  // Picks the folder the exported previews are written to.
  pickExportFolder: () => ipcRenderer.invoke('image:pick-folder'),
  // Writes an exported preview image; picks a folder when none is given yet.
  exportImage: (payload) => ipcRenderer.invoke('image:export', payload),
  // Renders one order preview in the main process's hidden window and
  // returns the captured JPEG bytes.
  capturePreview: (order) => ipcRenderer.invoke('preview:capture', order),
  // Used by the hidden preview window only.
  onPreviewRequest: (callback) => {
    const handler = (_event, payload) => callback(payload)
    ipcRenderer.on('preview:render', handler)
    return () => ipcRenderer.removeListener('preview:render', handler)
  },
  reportPreviewReady: (payload) => ipcRenderer.send('preview:ready', payload),
  // Export batches: one per download run of the bulk screen.
  createBatch: (payload) => ipcRenderer.invoke('batch:create', payload),
  linkBatchOrders: (payload) => ipcRenderer.invoke('batch:link-orders', payload),
  listBatches: (options) => ipcRenderer.invoke('batch:list', options),
  getBatch: (id) => ipcRenderer.invoke('batch:get', id),
  updateBatchProgress: (payload) => ipcRenderer.invoke('batch:update-progress', payload),
  deleteBatch: (id) => ipcRenderer.invoke('batch:delete', id),
  getSpreadsheetTemplate: () => ipcRenderer.invoke('spreadsheet:template'),
  parseSpreadsheet: (buffer) => ipcRenderer.invoke('spreadsheet:parse', { buffer }),
  // Updates: main owns electron-updater, the renderer only invokes and listens.
  checkForUpdates: () => ipcRenderer.invoke('updates:check'),
  downloadAndInstall: () => ipcRenderer.invoke('updates:download-and-install'),
  installNow: () => ipcRenderer.invoke('updates:install-now'),
  // Data folder location: the user can pick where orders and images are stored.
  dataInfo: () => ipcRenderer.invoke('data:info'),
  dataChooseFolder: () => ipcRenderer.invoke('data:choose-folder'),

  // Returns an unsubscribe function, matching the other listener-style APIs.
  onUpdateStatus: (callback) => {
    const handler = (_event, payload) => callback(payload)
    ipcRenderer.on('updates:install', handler)
    return () => ipcRenderer.removeListener('updates:install', handler)
  }
})
