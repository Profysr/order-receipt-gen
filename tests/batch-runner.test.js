import { test } from 'node:test'
import assert from 'node:assert/strict'
import { makeBatchNumber, runBatchExport } from '../src/renderer/src/pages/bulk/runBatch.js'

function entry(trackingId) {
  return {
    orderId: '111-123456-12345678',
    senderName: 'EPIC TRADINGS LLC',
    senderZip: '30253-5029',
    shippingDate: '2026-10-27',
    expectedDelivery: '2026-11-04',
    purchaseDate: '2026-10-26',
    customerName: 'Corrie MacAllister',
    destStreet: 'Loon Lake',
    destState: 'WA',
    destZip: '99148-9625',
    shippingService: 'USPS Priority Mail',
    trackingId,
    tax: '5.44',
    items: [
      {
        productImage: 'images/a.webp',
        productName: 'Mouse',
        asin: 'B0GGJHDKN2',
        sku: 'VY-NQQG-83TI',
        orderItemId: '173396920676201',
        quantity: '1',
        unitPrice: '67.99'
      }
    ]
  }
}

const jobs = [
  { rowNumber: 2, trackingId: 'AAA', dbId: 'db-1', entry: entry('AAA') },
  { rowNumber: 3, trackingId: 'BBB', dbId: 'db-2', entry: entry('BBB') }
]

function fakeApi(overrides = {}) {
  const calls = { saved: [], created: [], linked: [], progress: [] }
  let counter = 0
  return {
    calls,
    async saveOrder(payload) {
      calls.saved.push(payload)
      counter += 1
      return { order: { id: payload.order.id || `order-${counter}` } }
    },
    async createBatch(payload) {
      calls.created.push(payload)
      return { id: 'batch-1', batchNumber: payload.batchNumber }
    },
    async linkBatchOrders(payload) {
      calls.linked.push(payload)
      return payload.orderIds.length
    },
    async updateBatchProgress(payload) {
      calls.progress.push(payload)
      return true
    },
    ...overrides
  }
}

test('the batch number carries the date and the time', () => {
  const number = makeBatchNumber(new Date(2026, 11, 3, 9, 5, 7, 42))
  assert.equal(number, 'BATCH-20261203-090507-042')
})

test('every order is saved and linked into one batch', async () => {
  const api = fakeApi()
  const result = await runBatchExport({
    api,
    jobs,
    exportOne: async (job) => `C:\\out\\${job.trackingId}.jpg`
  })

  assert.equal(api.calls.saved.length, 2)
  assert.equal(api.calls.saved[0].order.id, 'db-1')
  assert.equal(api.calls.saved[0].order.orderId, '111-123456-12345678')
  assert.equal(api.calls.saved[0].items[0].productName, 'Mouse')

  assert.equal(api.calls.created.length, 1)
  assert.deepEqual(api.calls.created[0].orderIds, ['db-1', 'db-2'])

  assert.equal(result.batchId, 'batch-1')
  assert.equal(result.succeeded, 2)
  assert.equal(result.failed, 0)
})

test('an order whose preview failed stays in the batch', async () => {
  const api = fakeApi()
  const result = await runBatchExport({
    api,
    jobs,
    exportOne: async (job) => {
      if (job.trackingId === 'BBB') throw new Error('The image was not written.')
      return `C:\\out\\${job.trackingId}.jpg`
    }
  })

  assert.deepEqual(api.calls.created[0].orderIds, ['db-1', 'db-2'])
  assert.equal(result.succeeded, 1)
  assert.equal(result.failed, 1)
})

test('an order that could not be saved is not linked', async () => {
  const api = fakeApi({
    async saveOrder(payload) {
      if (payload.order.id === 'db-2') throw new Error('The database is locked.')
      return { order: { id: 'db-1' } }
    }
  })
  const result = await runBatchExport({
    api,
    jobs,
    exportOne: async (job) => `C:\\out\\${job.trackingId}.jpg`
  })

  assert.deepEqual(api.calls.created[0].orderIds, ['db-1'])
  assert.equal(result.succeeded, 1)
  assert.equal(result.failed, 1)
})

test('no batch is created when nothing could be saved', async () => {
  const api = fakeApi({
    async saveOrder() {
      throw new Error('The database is locked.')
    }
  })
  const result = await runBatchExport({
    api,
    jobs,
    exportOne: async () => 'never'
  })

  assert.equal(api.calls.created.length, 0)
  assert.equal(result.batchId, null)
  assert.equal(result.failed, 2)
})

test('a retry adds its orders to the batch it already has', async () => {
  const api = fakeApi()
  const result = await runBatchExport({
    api,
    jobs,
    exportOne: async (job) => `C:\\out\\${job.trackingId}.jpg`,
    batchId: 'batch-1'
  })

  assert.equal(api.calls.created.length, 0)
  assert.equal(api.calls.linked.length, 1)
  assert.equal(api.calls.linked[0].batchId, 'batch-1')
  assert.equal(result.batchId, 'batch-1')
})
