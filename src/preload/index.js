import { contextBridge, ipcRenderer } from 'electron'

contextBridge.exposeInMainWorld('orderApi', {
  getAppInfo: () => ipcRenderer.invoke('app:info'),
  getBootstrap: () => ipcRenderer.invoke('order:bootstrap'),
  listOrders: (options) => ipcRenderer.invoke('order:list', options),
  getOrder: (id) => ipcRenderer.invoke('order:get', id),
  deleteOrder: (id) => ipcRenderer.invoke('order:delete', id),
  saveOrder: (payload) => ipcRenderer.invoke('order:save', payload),
  saveImage: (bytes) => ipcRenderer.invoke('image:save', bytes),
  readImage: (path) => ipcRenderer.invoke('image:read', path),
  // Reads an image file from disk for the bulk product-image column.
  readLocalImage: (path) => ipcRenderer.invoke('image:read-local', path),
  // Picks the folder the exported previews are written to.
  pickExportFolder: () => ipcRenderer.invoke('image:pick-folder'),
  // Writes an exported preview image; picks a folder when none is given yet.
  exportImage: (payload) => ipcRenderer.invoke('image:export', payload),
  getSpreadsheetTemplate: () => ipcRenderer.invoke('spreadsheet:template'),
  parseSpreadsheet: (buffer) => ipcRenderer.invoke('spreadsheet:parse', { buffer })
})
