// TEMPORARY benchmark page (deleted after the investigation).
// 1. Renders the real OrderPreview off-screen, exactly like exportImage.jsx,
//    and times html-to-image there.
// 2. Then moves the same, already laid-out node into the document flow so the
//    main process can time Chromium's capturePage on it.
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import { toCanvas } from 'html-to-image'
import './invoice/order-preview.css'
import { orderToDraft } from '../../shared/order.js'
import OrderPreview from './invoice/OrderPreview.jsx'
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

function blobToDataUrl(blob) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(new Error('read failed'))
    reader.readAsDataURL(blob)
  })
}

async function inlineProductImages(host) {
  const imgs = [...host.querySelectorAll('img')].filter((img) =>
    img.src.startsWith('amz-img://')
  )
  await Promise.all(
    imgs.map(async (img) => {
      try {
        const path = decodeURIComponent(new URL(img.src).pathname).replace(/^\/+/, '')
        const bytes = await window.orderApi.readImage(path)
        img.src = await blobToDataUrl(new Blob([bytes], { type: 'image/webp' }))
        await img.decode()
      } catch {
        /* broken image, same as on screen */
      }
    })
  )
}

const WIDTH = Number(new URL(location.href).searchParams.get('w') || 1600)
const PIXEL_RATIO = Number(new URL(location.href).searchParams.get('pr') || 2)

async function run() {
  const draft = orderToDraft({ ...raw.order, items: raw.items })
  const host = document.createElement('div')
  // Exactly what exportImage.jsx does: off-screen but laid out.
  host.style.cssText = `position:fixed; left:-10000px; top:0; width:${WIDTH}px;`
  document.body.appendChild(host)
  const root = createRoot(host)
  flushSync(() => root.render(<OrderPreview order={draft} />))
  await document.fonts.ready
  await inlineProductImages(host)
  await Promise.all(
    [...host.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))
  )

  // --- path 1: html-to-image (what the app does today) ---
  const t0 = performance.now()
  const canvas = await toCanvas(host.firstElementChild, {
    pixelRatio: PIXEL_RATIO,
    backgroundColor: '#ffffff'
  })
  const t1 = performance.now()
  const jpeg = await new Promise((resolve) =>
    canvas.toBlob(resolve, 'image/jpeg', 0.92)
  )
  const t2 = performance.now()
  window.__HTML_TO_IMAGE = {
    rasterMs: Math.round(t1 - t0),
    encodeMs: Math.round(t2 - t1),
    width: canvas.width,
    height: canvas.height,
    jpegBytes: jpeg.size
  }
  window.__H2I_B64 = await new Promise((resolve) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.readAsDataURL(jpeg)
  })

  // --- hand the same node to the main process for capturePage ---
  const rect = host.getBoundingClientRect()
  window.__HEIGHT = Math.ceil(rect.height)
  window.__WIDTH = WIDTH
  window.__DPR = window.devicePixelRatio
  host.style.cssText = `position:static; width:${WIDTH}px; background:#fff;`
  document.body.style.cssText = 'margin:0;'
  await new Promise((r) => requestAnimationFrame(() => requestAnimationFrame(r)))
  window.__READY = true
}

run().catch((error) => {
  window.__ERROR = error.message + '\n' + error.stack
})
