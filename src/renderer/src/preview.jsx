// The preview-only renderer entry.
//
// The main process keeps this page in a hidden window and photographs it
// with capturePage(). It renders one order at a time and reports the size
// of the preview, so the window can be sized to fit it exactly.
import { flushSync } from 'react-dom'
import { createRoot } from 'react-dom/client'
import './invoice/order-preview.css'
import OrderPreview from './invoice/OrderPreview.jsx'
import { PREVIEW_WIDTH } from '../../shared/preview.js'

// The page is only ever a frame for the preview: no scrollbars, no margins.
document.documentElement.style.overflow = 'hidden'
document.body.style.cssText = 'margin:0; overflow:hidden; background:#fff;'

const host = document.createElement('div')
host.style.cssText = `position:absolute; top:0; left:0; width:${PREVIEW_WIDTH}px; background:#fff;`
document.body.appendChild(host)

const root = createRoot(host)

// The product photos are served over amz-img://, which this window can load
// directly. Wait for them, or the capture would show empty boxes.
async function waitForImages() {
  await Promise.all(
    [...host.querySelectorAll('img')].map((img) => img.decode().catch(() => {}))
  )
}

window.orderApi.onPreviewRequest(async (payload) => {
  const { id, order } = payload
  try {
    flushSync(() => root.render(<OrderPreview order={order} />))
    await document.fonts.ready
    await waitForImages()
    const rect = host.getBoundingClientRect()
    window.orderApi.reportPreviewReady({
      id,
      width: PREVIEW_WIDTH,
      height: Math.ceil(rect.height),
      devicePixelRatio: window.devicePixelRatio
    })
  } catch (error) {
    window.orderApi.reportPreviewReady({
      id,
      error: error instanceof Error ? error.message : String(error)
    })
  }
})
