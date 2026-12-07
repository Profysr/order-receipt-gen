import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { readBulkImage } from '../src/main/local-image.js'

async function withImageFolder(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'amz-bulk-images-'))
  try {
    return await fn(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('readBulkImage reads a file name from the configured folder', async () => {
  await withImageFolder(async (dir) => {
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47])
    writeFileSync(join(dir, 'xyz.png'), bytes)

    const result = await readBulkImage('xyz.png', dir)
    assert.deepEqual([...result], [...bytes])
  })
})

test('readBulkImage reports a missing file', async () => {
  await withImageFolder(async (dir) => {
    await assert.rejects(readBulkImage('missing.png', dir), /Image file not found/)
  })
})

test('readBulkImage rejects paths outside the configured folder', async () => {
  await withImageFolder(async (dir) => {
    await assert.rejects(readBulkImage('../xyz.png', dir), /file name without folders/)
  })
})

test('readBulkImage asks for a folder when none is configured', async () => {
  await assert.rejects(readBulkImage('xyz.png', ''), /Choose one in Settings/)
})
