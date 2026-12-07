import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync, writeFileSync, existsSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import {
  defaultBulkImageRoot,
  readConfiguredBulkImageRoot,
  readConfiguredRoot,
  resolveBulkImageRoot,
  writeConfiguredBulkImageRoot,
  writeConfiguredRoot,
  resolveDataRoot
} from '../src/main/data-location.js'

function withDefaultDir(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'amz-data-location-'))
  try {
    return fn(dir)
  } finally {
    rmSync(dir, { recursive: true, force: true })
  }
}

test('readConfiguredRoot returns undefined when nothing was configured', () => {
  withDefaultDir((dir) => {
    assert.equal(readConfiguredRoot(dir), undefined)
  })
})

test('writeConfiguredRoot then readConfiguredRoot round trips', () => {
  withDefaultDir((dir) => {
    const root = join(dir, 'chosen-data')
    writeConfiguredRoot(dir, root)
    assert.equal(readConfiguredRoot(dir), root)
  })
})

test('the bulk image folder is saved independently of the data folder', () => {
  withDefaultDir((dir) => {
    const dataRoot = join(dir, 'chosen-data')
    const imageRoot = join(dir, 'chosen-images')
    writeConfiguredBulkImageRoot(dir, imageRoot)
    writeConfiguredRoot(dir, dataRoot)
    assert.equal(readConfiguredRoot(dir), dataRoot)
    assert.equal(readConfiguredBulkImageRoot(dir), imageRoot)
  })
})

test('resolveBulkImageRoot creates the default folder inside the data root', () => {
  withDefaultDir((dir) => {
    const dataRoot = join(dir, 'chosen-data')
    const expected = defaultBulkImageRoot(dataRoot)

    assert.equal(resolveBulkImageRoot(dir, dataRoot), expected)
    assert.equal(existsSync(expected), true)
  })
})

test('resolveBulkImageRoot uses the configured folder when it is usable', () => {
  withDefaultDir((dir) => {
    const dataRoot = join(dir, 'chosen-data')
    const imageRoot = join(dir, 'chosen-images')
    writeConfiguredBulkImageRoot(dir, imageRoot)

    assert.equal(resolveBulkImageRoot(dir, dataRoot), imageRoot)
    assert.equal(existsSync(imageRoot), true)
  })
})

test('resolveDataRoot falls back to the default when nothing is configured', () => {
  withDefaultDir((dir) => {
    assert.equal(resolveDataRoot(dir), dir)
    assert.equal(existsSync(dir), true)
  })
})

test('resolveDataRoot uses the configured root when it exists', () => {
  withDefaultDir((dir) => {
    const root = join(dir, 'chosen-data')
    writeConfiguredRoot(dir, root)
    assert.equal(resolveDataRoot(dir), root)
    assert.equal(existsSync(root), true)
  })
})

test('resolveDataRoot falls back to the default when the configured path is a file', () => {
  withDefaultDir((dir) => {
    const file = join(dir, 'not-a-directory')
    writeFileSync(file, 'not a directory')
    writeConfiguredRoot(dir, file)
    assert.equal(resolveDataRoot(dir), dir)
  })
})
