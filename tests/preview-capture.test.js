import { test } from 'node:test'
import assert from 'node:assert/strict'
import { PREVIEW_WIDTH, captureGeometry } from '../src/shared/preview.js'

test('the exported preview is as wide as Amazon\'s own order page', () => {
  // Below this the Sales proceeds sidebar squeezes its labels onto two lines.
  assert.equal(PREVIEW_WIDTH, 1600)
})

test('the exported image is the preview at the screen\'s own scale', () => {
  for (const devicePixelRatio of [1, 1.25, 1.5, 2, 3]) {
    const geometry = captureGeometry({
      cssWidth: PREVIEW_WIDTH,
      cssHeight: 1300,
      devicePixelRatio
    })
    assert.equal(geometry.bitmapWidth, PREVIEW_WIDTH * devicePixelRatio)
    assert.equal(geometry.bitmapHeight, 1300 * devicePixelRatio)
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
  assert.equal(geometry.bitmapWidth, PREVIEW_WIDTH)
  assert.equal(geometry.bitmapHeight, 1300)
})
