import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { uniqueTargetPath, writeExportedImage } from '../src/main/export-image.js'

function withDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'amz-export-'))
  try {
    return fn(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('the file name keeps only Windows-safe characters', () => {
  withDir((dir) => {
    const target = uniqueTargetPath(dir, 'bad<>:"/\\|?*name.jpg')
    const fileName = target.slice(dir.length + 1)
    assert.doesNotMatch(fileName, /[<>:"/\\|?*]/)
    assert.match(fileName, /\.jpg$/)
  })
})

test('existing files are never overwritten', () => {
  withDir((dir) => {
    writeFileSync(join(dir, '1Z999.jpg'), 'first')

    assert.equal(uniqueTargetPath(dir, '1Z999.jpg'), join(dir, '1Z999 (2).jpg'))

    writeFileSync(join(dir, '1Z999 (2).jpg'), 'second')
    assert.equal(uniqueTargetPath(dir, '1Z999.jpg'), join(dir, '1Z999 (3).jpg'))
  })
})

test('writeExportedImage writes the bytes and returns the path', () => {
  withDir((dir) => {
    const bytes = Buffer.from([0xff, 0xd8, 0xff, 0xe0])
    const path = writeExportedImage(dir, '1Z999.jpg', bytes)

    assert.deepEqual(readFileSync(path), bytes)
  })
})

test('an empty or missing name still produces a usable file name', () => {
  withDir((dir) => {
    assert.match(uniqueTargetPath(dir, ''), /order-preview\.png$/)
    assert.match(uniqueTargetPath(dir, null), /order-preview\.png$/)
  })
})
