import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  PREVIEW_SCALE,
  PREVIEW_WIDTH,
  captureGeometry
} from '../src/shared/preview.js'

test('the exported preview is as wide as Amazon\'s own order page', () => {
  // Below this the Sales proceeds sidebar squeezes its labels onto two lines.
  assert.equal(PREVIEW_WIDTH, 1600)
})

test('the bitmap is the same size whatever the screen scale is', () => {
  for (const devicePixelRatio of [1, 1.25, 1.5, 2, 3]) {
    const geometry = captureGeometry({
      cssWidth: PREVIEW_WIDTH,
      cssHeight: 1300,
      devicePixelRatio
    })
    assert.equal(geometry.bitmapWidth, PREVIEW_WIDTH * PREVIEW_SCALE)
    assert.equal(geometry.bitmapHeight, 1300 * PREVIEW_SCALE)
  }
})

test('the zoom keeps the layout at the preview width', () => {
  for (const devicePixelRatio of [1, 1.25, 1.5, 2, 3]) {
    const geometry = captureGeometry({
      cssWidth: PREVIEW_WIDTH,
      cssHeight: 1300,
      devicePixelRatio
    })
    // The window is measured in window pixels, the layout in CSS pixels.
    const viewport = geometry.windowWidth / geometry.zoom
    assert.ok(
      viewport >= PREVIEW_WIDTH,
      `viewport ${viewport} is narrower than the preview at ${devicePixelRatio}x`
    )
    assert.ok(viewport < PREVIEW_WIDTH + 4, 'the window is needlessly wide')
  }
})

test('the window is never smaller than the preview', () => {
  const geometry = captureGeometry({
    cssWidth: PREVIEW_WIDTH,
    cssHeight: 1300,
    devicePixelRatio: 1.25
  })
  assert.ok(geometry.windowWidth > PREVIEW_WIDTH)
  assert.ok(geometry.windowHeight > 1300)
})

test('a missing screen scale is treated as 1', () => {
  const geometry = captureGeometry({
    cssWidth: PREVIEW_WIDTH,
    cssHeight: 1300,
    devicePixelRatio: 0
  })
  assert.equal(geometry.zoom, PREVIEW_SCALE)
  assert.equal(geometry.bitmapWidth, PREVIEW_WIDTH * PREVIEW_SCALE)
})
