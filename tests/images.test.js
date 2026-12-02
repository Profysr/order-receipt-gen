import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  MAX_IMAGE_BYTES,
  checkImageFile,
  sniffImageMime
} from '../src/shared/image-rules.js'

test('sniffImageMime detects PNG and JPEG from their magic bytes', () => {
  assert.equal(sniffImageMime(Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), 'image/png')
  assert.equal(sniffImageMime(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg')
})

test('sniffImageMime rejects anything that is not a PNG or JPEG', () => {
  assert.equal(sniffImageMime(Uint8Array.from([0x47, 0x49, 0x46, 0x38])), null)
  assert.equal(sniffImageMime(new Uint8Array(0)), null)
  assert.equal(sniffImageMime(null), null)
})

test('checkImageFile rejects oversized files and unsupported types', () => {
  assert.match(
    checkImageFile({ size: MAX_IMAGE_BYTES + 1, type: 'image/png' }),
    /larger than 5 MB/
  )
  assert.match(checkImageFile({ size: 100, type: 'image/gif' }), /Only PNG or JPG/)
  assert.equal(checkImageFile({ size: 100, type: 'image/png' }), null)
  assert.equal(checkImageFile({ size: 100, type: '' }), null)
})
