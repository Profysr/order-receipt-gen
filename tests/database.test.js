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

test('saves an order with items and a product image', () => {
  withStore((db) => {
    const saved = db.saveOrder(
      {
        orderNumber: '113-6013387-7461851',
        trackingNumber: '1Z9999999999999999',
        orderDate: '2026-12-02',
        buyerName: 'Danielle',
        shippingAddress: '123 Main St',
        paymentMethod: 'Credit card',
        itemsTotal: 67.99,
        tax: 5.61,
        grandTotal: 73.6
      },
      [{ product: 'Mouse', quantity: 2, price: 25, productImage: 'data:image/png;base64,AAA' }]
    )

    const order = db.getOrder(saved.id)
    assert.equal(order.order_number, '113-6013387-7461851')
    assert.equal(order.items.length, 1)
    assert.equal(order.items[0].product, 'Mouse')
    assert.equal(order.items[0].product_image, 'data:image/png;base64,AAA')
  })
})

test('orders round-trip through list', () => {
  withStore((db) => {
    db.saveOrder({ orderNumber: 'ORD-0001' }, [])
    db.saveOrder({ orderNumber: 'ORD-0002' }, [])
    const result = db.listOrders({ page: 1, pageSize: 10 })
    assert.equal(result.rows.length, 2)
    assert.equal(result.total, 2)
  })
})

test('list filters by order, tracking or buyer and paginates', () => {
  withStore((db) => {
    db.saveOrder(
      { orderNumber: '113-6013387-7461851', trackingNumber: '1Z111', buyerName: 'Danielle' },
      []
    )
    db.saveOrder({ orderNumber: 'ORD-0002', trackingNumber: '1Z222', buyerName: 'Marco' }, [])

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
    db.saveOrder({ orderNumber: first }, [])
    const second = db.nextOrderNumber()
    assert.equal(first, 'ORD-0001')
    assert.equal(second, 'ORD-0002')
  })
})

test('nextOrderNumber is not reset by a user-entered order number', () => {
  withStore((db) => {
    db.saveOrder({ orderNumber: '113-6013387-7461851' }, [])
    db.saveOrder({ orderNumber: 'ORD-0001' }, [])
    assert.equal(db.nextOrderNumber(), 'ORD-0002')
  })
})

test('saving the same order id twice updates instead of duplicating', () => {
  withStore((db) => {
    db.saveOrder({ id: 'fixed-id', orderNumber: 'A' }, [{ product: 'X', quantity: 1, price: 1 }])
    db.saveOrder({ id: 'fixed-id', orderNumber: 'B' }, [{ product: 'Y', quantity: 2, price: 2 }])
    const order = db.getOrder('fixed-id')
    assert.equal(order.order_number, 'B')
    assert.equal(order.items.length, 1)
    assert.equal(order.items[0].product, 'Y')
  })
})
