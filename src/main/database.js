import { mkdirSync } from 'node:fs'
import { join } from 'node:path'
import { randomUUID } from 'node:crypto'
import { DatabaseSync } from 'node:sqlite'

const DEFAULT_PAGE_SIZE = 15

const migrations = [
  {
    version: 1,
    sql: `
      CREATE TABLE settings (
        key TEXT PRIMARY KEY,
        value TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE orders (
        id TEXT PRIMARY KEY,
        order_number TEXT NOT NULL,
        tracking_number TEXT NOT NULL DEFAULT '',
        order_date TEXT NOT NULL,
        buyer_name TEXT NOT NULL DEFAULT '',
        shipping_address TEXT NOT NULL DEFAULT '',
        payment_method TEXT NOT NULL DEFAULT '',
        items_total INTEGER NOT NULL DEFAULT 0,
        tax INTEGER NOT NULL DEFAULT 0,
        grand_total INTEGER NOT NULL DEFAULT 0,
        created_at TEXT NOT NULL,
        updated_at TEXT NOT NULL
      );

      CREATE TABLE order_items (
        id TEXT PRIMARY KEY,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        position INTEGER NOT NULL,
        product TEXT NOT NULL DEFAULT '',
        quantity INTEGER NOT NULL DEFAULT 0,
        price INTEGER NOT NULL DEFAULT 0,
        product_image TEXT,
        UNIQUE (order_id, position)
      );

      CREATE INDEX orders_created_at_idx ON orders(created_at DESC);
    `
  }
]

export function initializeUserData(userData) {
  const databasePath = join(userData, 'database')
  mkdirSync(databasePath, { recursive: true })
  return { database: join(databasePath, 'orders.sqlite') }
}

export function createDatabaseStore(dbPath) {
  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA journal_mode = WAL')

  let version = 0
  try {
    const row = db.prepare('SELECT value FROM settings WHERE key = ?').get('schema_version')
    if (row) version = Number(row.value)
  } catch {
    // settings table does not exist yet — fresh database
  }

  for (const migration of migrations) {
    if (migration.version > version) {
      db.exec(migration.sql)
      db.prepare(
        'INSERT INTO settings(key, value, updated_at) VALUES (?, ?, ?) ON CONFLICT(key) DO UPDATE SET value = excluded.value, updated_at = excluded.updated_at'
      ).run('schema_version', String(migration.version), new Date().toISOString())
      version = migration.version
    }
  }

  const now = () => new Date().toISOString()

  function nextOrderNumber() {
    // Only app-generated ORD-#### numbers participate in the counter; user-entered
    // order numbers (e.g. Amazon's "113-6013387-7461851") must not reset it.
    const row = db
      .prepare(
        `SELECT order_number FROM orders
         WHERE order_number LIKE 'ORD-%'
         ORDER BY CAST(SUBSTR(order_number, 5) AS INTEGER) DESC
         LIMIT 1`
      )
      .get()
    if (!row) return 'ORD-0001'
    const match = String(row.order_number).match(/ORD-(\d+)/)
    const n = match ? Number(match[1]) : 0
    return `ORD-${String(n + 1).padStart(4, '0')}`
  }

  return {
    getVersion: () => version,

    nextOrderNumber,

    saveOrder(order, items) {
      const id = order.id || randomUUID()
      const created = order.created_at || now()
      const updated = now()
      db.prepare(
        `INSERT INTO orders(id, order_number, tracking_number, order_date, buyer_name, shipping_address, payment_method, items_total, tax, grand_total, created_at, updated_at)
         VALUES (@id, @orderNumber, @trackingNumber, @orderDate, @buyerName, @shippingAddress, @paymentMethod, @itemsTotal, @tax, @grandTotal, @created, @updated)
         ON CONFLICT(id) DO UPDATE SET
           order_number=excluded.order_number, tracking_number=excluded.tracking_number,
           order_date=excluded.order_date, buyer_name=excluded.buyer_name,
           shipping_address=excluded.shipping_address, payment_method=excluded.payment_method,
           items_total=excluded.items_total, tax=excluded.tax, grand_total=excluded.grand_total,
           updated_at=excluded.updated_at`
      ).run({
        id,
        orderNumber: order.orderNumber || nextOrderNumber(),
        trackingNumber: order.trackingNumber || '',
        orderDate: order.orderDate || '',
        buyerName: order.buyerName || '',
        shippingAddress: order.shippingAddress || '',
        paymentMethod: order.paymentMethod || '',
        itemsTotal: order.itemsTotal || 0,
        tax: order.tax || 0,
        grandTotal: order.grandTotal || 0,
        created,
        updated
      })

      db.prepare('DELETE FROM order_items WHERE order_id = ?').run(id)
      const insertItem = db.prepare(
        `INSERT INTO order_items(id, order_id, position, product, quantity, price, product_image)
         VALUES (@id, @orderId, @position, @product, @quantity, @price, @productImage)`
      )
      ;(items || []).forEach((item, index) => {
        insertItem.run({
          id: randomUUID(),
          orderId: id,
          position: index,
          product: item.product || '',
          quantity: item.quantity || 0,
          price: item.price || 0,
          productImage: item.productImage || null
        })
      })

      return { id }
    },

    getOrder(id) {
      const order = db.prepare('SELECT * FROM orders WHERE id = ?').get(id)
      if (!order) return null
      const items = db
        .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY position')
        .all(order.id)
      return { ...order, items }
    },

    listOrders(options = {}) {
      const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search = '' } = options
      const offset = (page - 1) * pageSize
      const term = String(search ?? '').trim()
      // The pattern is always bound: node:sqlite rejects a named parameter the
      // statement does not use, so the search clause cannot be dropped.
      const pattern = term ? `%${term}%` : null
      const where =
        'WHERE (@pattern IS NULL OR order_number LIKE @pattern OR tracking_number LIKE @pattern OR buyer_name LIKE @pattern)'

      const total = db.prepare(`SELECT COUNT(*) AS count FROM orders ${where}`).get({ pattern }).count
      const rows = db
        .prepare(
          `SELECT * FROM orders ${where} ORDER BY created_at DESC LIMIT @pageSize OFFSET @offset`
        )
        .all({ pattern, pageSize, offset })

      return {
        rows: rows.map((row) => {
          const items = db
            .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY position')
            .all(row.id)
          return { ...row, items }
        }),
        total
      }
    },

    deleteOrder(id) {
      const deleted = db.prepare('DELETE FROM orders WHERE id = ?').run(id).changes > 0
      return deleted
    },

    close() {
      db.close()
    }
  }
}
