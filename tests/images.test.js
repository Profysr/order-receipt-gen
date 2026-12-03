import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, utimesSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createImageStore } from '../src/main/images.js'
import {
  MAX_IMAGE_BYTES,
  MAX_STORED_IMAGE_BYTES,
  checkImageFile,
  isWebp,
  sniffImageMime
} from '../src/shared/image-rules.js'

// A minimal WebP container: "RIFF" + size + "WEBP".
function webpBytes(payload = 'vp8 ') {
  const bytes = Buffer.alloc(16)
  bytes.write('RIFF', 0, 'ascii')
  bytes.writeUInt32LE(12, 4)
  bytes.write('WEBP', 8, 'ascii')
  bytes.write(payload, 12, 'ascii')
  return bytes
}

function withStore(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'amz-images-'))
  try {
    return fn(createImageStore(dir), dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

// Make a stored file look older than the sweep's grace period.
function backdate(store, dir, path) {
  const old = new Date(Date.now() - 2 * 60 * 60 * 1000)
  utimesSync(join(dir, path.replace(/\//g, '\\')), old, old)
}

test('sniffImageMime detects PNG and JPEG from their magic bytes', () => {
  assert.equal(sniffImageMime(Uint8Array.from([0x89, 0x50, 0x4e, 0x47])), 'image/png')
  assert.equal(sniffImageMime(Uint8Array.from([0xff, 0xd8, 0xff, 0xe0])), 'image/jpeg')
})

test('sniffImageMime rejects anything that is not a PNG or JPEG', () => {
  assert.equal(sniffImageMime(Uint8Array.from([0x47, 0x49, 0x46, 0x38])), null)
  assert.equal(sniffImageMime(new Uint8Array(0)), null)
  assert.equal(sniffImageMime(null), null)
})

test('isWebp checks the RIFF/WEBP header', () => {
  assert.equal(isWebp(webpBytes()), true)
  assert.equal(isWebp(Buffer.from('not an image at all')), false)
  assert.equal(isWebp(null), false)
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

test('the store keeps every image as a WebP file', () => {
  withStore((store) => {
    const saved = store.save(webpBytes())

    assert.match(saved.path, /^images\/[0-9a-f-]+\.webp$/)
    assert.equal(saved.mime, 'image/webp')
    assert.ok(store.read(saved.path))
  })
})

test('the store refuses anything that is not a WebP', () => {
  withStore((store) => {
    assert.throws(() => store.save(Buffer.from('not an image')), /could not be read/)

    const oversized = Buffer.concat([webpBytes(), Buffer.alloc(MAX_STORED_IMAGE_BYTES)])
    assert.throws(() => store.save(oversized), /larger than 2 MB/)
  })
})

test('the store only serves files inside the image folder', () => {
  withStore((store) => {
    assert.equal(store.read('images/../../secret.txt'), null)
    assert.equal(store.read('database/orders.sqlite'), null)
    assert.equal(store.remove('images/../../secret.txt'), false)
  })
})

test('the sweep keeps the files an order refers to', () => {
  withStore((store, dir) => {
    const kept = store.save(webpBytes())
    backdate(store, dir, kept.path)

    store.sweep([kept.path])

    assert.ok(store.read(kept.path))
  })
})

test('the sweep keeps an image that was just imported', () => {
  withStore((store) => {
    // An import writes its images before the orders that use them exist: the file is not an orphan yet, so a restart must not delete it.
    const fresh = store.save(webpBytes())
    store.sweep([])
    assert.ok(store.read(fresh.path))
  })
})

test('the sweep deletes an old image no order refers to', () => {
  withStore((store, dir) => {
    const orphan = store.save(webpBytes())
    backdate(store, dir, orphan.path)
    store.sweep([])
    assert.equal(store.read(orphan.path), null)
  })
})
