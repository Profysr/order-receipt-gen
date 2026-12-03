// TEMPORARY probe page (deleted after the investigation).
// Renders the real OrderPreview export for one real order and hands the
// resulting JPEG back as base64 so the main process can save it to disk.
import './invoice/order-preview.css'
import { orderToDraft } from '../../shared/order.js'
import { exportOrderImage } from './invoice/exportImage.jsx'
import raw from '../preview-probe-order.json'

const IMAGE_DIR = '/@fs/C:/Users/mprof/AppData/Roaming/arp/images/'

window.orderApi = {
  readImage: async (path) => {
    const name = String(path).split('/').pop()
    const res = await fetch(IMAGE_DIR + name)
    if (!res.ok) throw new Error('missing image ' + name)
    return new Uint8Array(await res.arrayBuffer())
  }
}

function toBase64(buffer) {
  const bytes = new Uint8Array(buffer)
  let binary = ''
  const chunk = 0x8000
  for (let i = 0; i < bytes.length; i += chunk) {
    binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk))
  }
  return btoa(binary)
}

async function run() {
  const draft = orderToDraft({ ...raw.order, items: raw.items })
  const started = performance.now()
  const blob = await exportOrderImage(draft)
  const ms = Math.round(performance.now() - started)
  const buffer = await blob.arrayBuffer()
  window.__EXPORT_B64 = toBase64(buffer)
  window.__EXPORT_INFO = { ms, bytes: buffer.byteLength }
  document.title = 'probe-ready'
}

run().catch((error) => {
  window.__EXPORT_ERROR = error.message + '\n' + error.stack
  document.title = 'probe-error'
})
