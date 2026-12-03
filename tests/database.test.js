import { test } from 'node:test'
import assert from 'node:assert/strict'
import { mkdtempSync, rmSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { createDatabaseStore, initializeUserData } from '../src/main/database.js'

function withStore(fn) {
  const dir = mkdtempSync(join(tmpdir(), 'amz-db-'))
  const paths = initializeUserData(dir)
  const db = createDatabaseStore(paths.database)
  try {
    return fn(db)
  } finally {
    db.close()
    rmSync(dir, { recursive: true, force: true })
  }
}

test('saves an order with its item and a product image', () => {
  withStore((db) => {
    const saved = db.saveOrder(
      {
        orderId: '111-5182195-7461851',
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
        trackingId: '9201990367007536409945',
        subtotal: 6799,
        tax: 544,
        refund: 7343
      },
      [
        {
          productName: 'Mouse',
          asin: 'B0GGJHDKN2',
          sku: 'VY-NQQG-83TI',
          orderItemId: '173396920676201',
          quantity: 2,
          unitPrice: 3399,
          productImage: 'images/abc.jpg'
        }
      ]
    )

    const order = db.getOrder(saved.id)
    assert.equal(order.order_id, '111-5182195-7461851')
    assert.equal(order.sender_zip, '30253-5029')
    assert.equal(order.customer_name, 'Corrie MacAllister')
    assert.equal(order.dest_state, 'WA')
    assert.equal(order.shipping_service, 'USPS Priority Mail')
    assert.equal(order.tracking_id, '9201990367007536409945')
    assert.equal(order.subtotal, 6799)
    assert.equal(order.refund, 7343)
    assert.equal(order.items.length, 1)
    assert.equal(order.items[0].product_name, 'Mouse')
    assert.equal(order.items[0].asin, 'B0GGJHDKN2')
    assert.equal(order.items[0].order_item_id, '173396920676201')
    assert.equal(order.items[0].unit_price, 3399)
    assert.equal(order.items[0].product_image, 'images/abc.jpg')
  })
})

test('tracks image paths and drops item rows when an order is deleted', () => {
  withStore((db) => {
    const saved = db.saveOrder(
      { orderId: 'ORD-0001' },
      [
        { productName: 'Mouse', productImage: 'images/a.jpg' },
        { productName: 'Keyboard', productImage: '' }
      ]
    )

    assert.deepEqual(db.getItemImagePaths(saved.id), ['images/a.jpg'])
    assert.deepEqual(db.listImagePaths(), ['images/a.jpg'])

    db.deleteOrder(saved.id)

    assert.equal(db.getOrder(saved.id), null)
    assert.deepEqual(db.listImagePaths(), [])
  })
})

test('orders round-trip through list', () => {
  withStore((db) => {
    db.saveOrder({ orderId: 'ORD-0001' }, [])
    db.saveOrder({ orderId: 'ORD-0002' }, [])
    const result = db.listOrders({ page: 1, pageSize: 10 })
    assert.equal(result.rows.length, 2)
    assert.equal(result.total, 2)
  })
})

test('stores the transparency choice of every item', () => {
  withStore((db) => {
    const saved = db.saveOrder(
      { orderId: 'ORD-0001' },
      [
        { productName: 'Mouse', transparency: false },
        { productName: 'Keyboard', transparency: true }
      ]
    )

    const order = db.getOrder(saved.id)
    assert.equal(order.items[0].transparency, 0)
    assert.equal(order.items[1].transparency, 1)
  })
})

test('list filters by order, tracking or customer and paginates', () => {
  withStore((db) => {
    db.saveOrder(
      { orderId: '111-5182195-7461851', trackingId: '1Z111', customerName: 'Danielle' },
      []
    )
    db.saveOrder({ orderId: 'ORD-0002', trackingId: '1Z222', customerName: 'Marco' }, [])

    assert.equal(db.listOrders({ search: 'danielle' }).total, 1)
    assert.equal(db.listOrders({ search: '1Z222' }).total, 1)
    assert.equal(db.listOrders({ search: 'ORD' }).total, 1)

    const page = db.listOrders({ page: 2, pageSize: 1 })
    assert.equal(page.rows.length, 1)
    assert.equal(page.total, 2)
  })
})

test('nextOrderNumber increments and keeps its own numbering scheme', () => {
  withStore((db) => {
    const first = db.nextOrderNumber()
    db.saveOrder({ orderId: first }, [])
    const second = db.nextOrderNumber()
    assert.equal(first, 'ORD-0001')
    assert.equal(second, 'ORD-0002')
  })
})

test('nextOrderNumber is not reset by a user-entered order number', () => {
  withStore((db) => {
    db.saveOrder({ orderId: '111-5182195-7461851' }, [])
    db.saveOrder({ orderId: 'ORD-0001' }, [])
    assert.equal(db.nextOrderNumber(), 'ORD-0002')
  })
})

test('saving the same order id twice updates instead of duplicating', () => {
  withStore((db) => {
    db.saveOrder(
      { id: 'fixed-id', orderId: 'A' },
      [{ productName: 'X', quantity: 1, unitPrice: 1 }]
    )
    db.saveOrder(
      { id: 'fixed-id', orderId: 'B' },
      [{ productName: 'Y', quantity: 2, unitPrice: 2 }]
    )
    const order = db.getOrder('fixed-id')
    assert.equal(order.order_id, 'B')
    assert.equal(order.items.length, 1)
    assert.equal(order.items[0].product_name, 'Y')
  })
})

test('a batch links its orders and keeps them in order', () => {
  withStore((db) => {
    const first = db.saveOrder({ id: 'order-1', orderId: 'A' }, [])
    const second = db.saveOrder({ id: 'order-2', orderId: 'B' }, [])

    const batch = db.createBatch('BATCH-1', [first.id, second.id])

    assert.equal(batch.batchNumber, 'BATCH-1')
    assert.equal(batch.totalOrders, 2)
    assert.equal(batch.status, 'pending')

    const loaded = db.getBatch(batch.id)
    assert.equal(loaded.orders.length, 2)
    assert.deepEqual(
      loaded.orders.map((order) => order.order_id),
      ['A', 'B']
    )
  })
})

test('a batch without orders is refused', () => {
  withStore((db) => {
    assert.throws(() => db.createBatch('BATCH-1', []))
    assert.throws(() => db.createBatch('', ['order-1']))
  })
})

test('batches are listed newest first and can be searched', () => {
  withStore((db) => {
    const order = db.saveOrder({ id: 'order-1', orderId: 'A' }, [])
    db.createBatch('BATCH-OLDER', [order.id])
    db.createBatch('BATCH-NEWER', [order.id])

    const all = db.listBatches({ page: 1, pageSize: 10 })
    assert.equal(all.total, 2)
    assert.deepEqual(
      all.rows.map((row) => row.batchNumber),
      ['BATCH-NEWER', 'BATCH-OLDER']
    )

    const found = db.listBatches({ search: 'older' })
    assert.equal(found.total, 1)
    assert.equal(found.rows[0].batchNumber, 'BATCH-OLDER')

    const page = db.listBatches({ page: 2, pageSize: 1 })
    assert.equal(page.rows.length, 1)
    assert.equal(page.total, 2)
  })
})

test('batch progress is stored and the batch keeps its orders', () => {
  withStore((db) => {
    const order = db.saveOrder({ id: 'order-1', orderId: 'A' }, [])
    const batch = db.createBatch('BATCH-1', [order.id])

    db.updateBatchProgress(batch.id, 'partially_failed', 3, 1)

    const loaded = db.getBatch(batch.id)
    assert.equal(loaded.status, 'partially_failed')
    assert.equal(loaded.successfulExports, 3)
    assert.equal(loaded.failedExports, 1)
    assert.equal(loaded.orders.length, 1)
  })
})

test('a retry links the orders it saved without duplicating the others', () => {
  withStore((db) => {
    const first = db.saveOrder({ id: 'order-1', orderId: 'A' }, [])
    const second = db.saveOrder({ id: 'order-2', orderId: 'B' }, [])
    const batch = db.createBatch('BATCH-1', [first.id])

    db.linkBatchOrders(batch.id, [first.id, second.id])

    const loaded = db.getBatch(batch.id)
    assert.equal(loaded.totalOrders, 2)
    assert.deepEqual(
      loaded.orders.map((order) => order.order_id),
      ['A', 'B']
    )
  })
})

test('deleting an order takes it out of its batch', () => {
  withStore((db) => {
    const order = db.saveOrder({ id: 'order-1', orderId: 'A' }, [])
    const batch = db.createBatch('BATCH-1', [order.id])

    db.deleteOrder(order.id)

    const loaded = db.getBatch(batch.id)
    assert.equal(loaded.orders.length, 0)
  })
})
