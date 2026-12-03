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
  },
  {
    version: 2,
    sql: `
      ALTER TABLE orders ADD COLUMN store_name TEXT NOT NULL DEFAULT 'EPIC TRADINGS LLC';
    `
  },
  {
    // The order form now mirrors the Amazon order-details page: sender,
    // order/dates, customer destination, a single item and the shipping
    // details. Renames keep the stored data; new columns get empty defaults.
    version: 3,
    sql: `
      ALTER TABLE orders RENAME COLUMN order_number TO order_id;
      ALTER TABLE orders RENAME COLUMN store_name TO sender_name;
      ALTER TABLE orders RENAME COLUMN order_date TO purchase_date;
      ALTER TABLE orders RENAME COLUMN buyer_name TO customer_name;
      ALTER TABLE orders RENAME COLUMN shipping_address TO dest_street;
      ALTER TABLE orders RENAME COLUMN tracking_number TO tracking_id;
      ALTER TABLE orders RENAME COLUMN items_total TO subtotal;
      ALTER TABLE orders RENAME COLUMN grand_total TO refund;
      ALTER TABLE orders ADD COLUMN sender_zip TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN shipping_date TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN expected_delivery TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN dest_state TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN dest_zip TEXT NOT NULL DEFAULT '';
      ALTER TABLE orders ADD COLUMN shipping_service TEXT NOT NULL DEFAULT '';

      ALTER TABLE order_items RENAME COLUMN product TO product_name;
      ALTER TABLE order_items RENAME COLUMN price TO unit_price;
      ALTER TABLE order_items ADD COLUMN asin TEXT NOT NULL DEFAULT '';
      ALTER TABLE order_items ADD COLUMN sku TEXT NOT NULL DEFAULT '';
      ALTER TABLE order_items ADD COLUMN order_item_id TEXT NOT NULL DEFAULT '';
    `
  },
  {
    // Product images are files in the userData folder now; the column holds
    // their relative path. The old inline base64 values are dropped.
    version: 4,
    sql: `
      UPDATE order_items SET product_image = NULL WHERE product_image LIKE 'data:%';
    `
  },
  {
    // Export batches: one row per download run of the bulk screen. The batch
    // links its orders; the orders stay the single source of truth.
    version: 5,
    sql: `
      CREATE TABLE export_batches (
        id TEXT PRIMARY KEY,
        batch_number TEXT NOT NULL UNIQUE,
        created_at TEXT NOT NULL,
        total_orders INTEGER NOT NULL DEFAULT 0 CHECK (total_orders >= 0),
        successful_exports INTEGER NOT NULL DEFAULT 0 CHECK (successful_exports >= 0),
        failed_exports INTEGER NOT NULL DEFAULT 0 CHECK (failed_exports >= 0),
        status TEXT NOT NULL DEFAULT 'pending'
          CHECK (status IN ('pending', 'completed', 'partially_failed', 'failed'))
      );

      CREATE TABLE export_batch_orders (
        id TEXT PRIMARY KEY,
        batch_id TEXT NOT NULL REFERENCES export_batches(id) ON DELETE CASCADE,
        order_id TEXT NOT NULL REFERENCES orders(id) ON DELETE CASCADE,
        sequence_number INTEGER NOT NULL CHECK (sequence_number >= 0),
        UNIQUE (batch_id, order_id)
      );

      CREATE INDEX export_batches_created_at_idx ON export_batches(created_at DESC);
      CREATE INDEX export_batch_orders_batch_id_idx ON export_batch_orders(batch_id);
    `
  },
  {
    // The Transparency badge is a per-item choice, so it is stored with the item.
    version: 6,
    sql: `
      ALTER TABLE order_items ADD COLUMN transparency INTEGER NOT NULL DEFAULT 1;
    `
  }
]

export function initializeUserData(userData) {
  const databasePath = join(userData, 'database')
  mkdirSync(databasePath, { recursive: true })
  return { root: userData, database: join(databasePath, 'orders.sqlite') }
}

export function createDatabaseStore(dbPath) {
  const db = new DatabaseSync(dbPath)
  db.exec('PRAGMA journal_mode = WAL')
  // Deleting an order must take its item rows (and their images) with it.
  db.exec('PRAGMA foreign_keys = ON')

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
        `SELECT order_id FROM orders
         WHERE order_id LIKE 'ORD-%'
         ORDER BY CAST(SUBSTR(order_id, 5) AS INTEGER) DESC
         LIMIT 1`
      )
      .get()
    if (!row) return 'ORD-0001'
    const match = String(row.order_id).match(/ORD-(\d+)/)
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
        `INSERT INTO orders(id, order_id, sender_name, sender_zip, shipping_date, expected_delivery, purchase_date, customer_name, dest_street, dest_state, dest_zip, shipping_service, tracking_id, subtotal, tax, refund, created_at, updated_at)
         VALUES (@id, @orderId, @senderName, @senderZip, @shippingDate, @expectedDelivery, @purchaseDate, @customerName, @destStreet, @destState, @destZip, @shippingService, @trackingId, @subtotal, @tax, @refund, @created, @updated)
         ON CONFLICT(id) DO UPDATE SET
           order_id=excluded.order_id, sender_name=excluded.sender_name,
           sender_zip=excluded.sender_zip,
           shipping_date=excluded.shipping_date,
           expected_delivery=excluded.expected_delivery,
           purchase_date=excluded.purchase_date,
           customer_name=excluded.customer_name,
           dest_street=excluded.dest_street, dest_state=excluded.dest_state,
           dest_zip=excluded.dest_zip,
           shipping_service=excluded.shipping_service,
           tracking_id=excluded.tracking_id,
           subtotal=excluded.subtotal, tax=excluded.tax, refund=excluded.refund,
           updated_at=excluded.updated_at`
      ).run({
        id,
        orderId: order.orderId || nextOrderNumber(),
        senderName: order.senderName || 'EPIC TRADINGS LLC',
        senderZip: order.senderZip || '',
        shippingDate: order.shippingDate || '',
        expectedDelivery: order.expectedDelivery || '',
        purchaseDate: order.purchaseDate || '',
        customerName: order.customerName || '',
        destStreet: order.destStreet || '',
        destState: order.destState || '',
        destZip: order.destZip || '',
        shippingService: order.shippingService || '',
        trackingId: order.trackingId || '',
        subtotal: order.subtotal || 0,
        tax: order.tax || 0,
        refund: order.refund || 0,
        created,
        updated
      })

      db.prepare('DELETE FROM order_items WHERE order_id = ?').run(id)
      const insertItem = db.prepare(
        `INSERT INTO order_items(id, order_id, position, product_name, asin, sku, order_item_id, quantity, unit_price, product_image, transparency)
         VALUES (@id, @orderId, @position, @productName, @asin, @sku, @orderItemId, @quantity, @unitPrice, @productImage, @transparency)`
      )
      ;(items || []).forEach((item, index) => {
        insertItem.run({
          id: randomUUID(),
          orderId: id,
          position: index,
          productName: item.productName || '',
          asin: item.asin || '',
          sku: item.sku || '',
          orderItemId: item.orderItemId || '',
          quantity: item.quantity || 0,
          unitPrice: item.unitPrice || 0,
          productImage: item.productImage || null,
          transparency: item.transparency === false ? 0 : 1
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

    // Image paths of one order, used to clean up files the order no longer
    // refers to.
    getItemImagePaths(orderId) {
      return db
        .prepare(
          `SELECT product_image FROM order_items
           WHERE order_id = ? AND product_image IS NOT NULL AND product_image <> ''`
        )
        .all(orderId)
        .map((row) => row.product_image)
    },

    // Every image path still in use, used by the orphan sweep.
    listImagePaths() {
      return db
        .prepare(
          `SELECT DISTINCT product_image FROM order_items
           WHERE product_image IS NOT NULL AND product_image <> ''`
        )
        .all()
        .map((row) => row.product_image)
    },

    listOrders(options = {}) {
      const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search = '' } = options
      const offset = (page - 1) * pageSize
      const term = String(search ?? '').trim()
      // The pattern is always bound: node:sqlite rejects a named parameter the
      // statement does not use, so the search clause cannot be dropped.
      const pattern = term ? `%${term}%` : null
      const where =
        'WHERE (@pattern IS NULL OR order_id LIKE @pattern OR tracking_id LIKE @pattern OR customer_name LIKE @pattern)'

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

    // One export batch: the run of the bulk screen that wrote the previews.
    // The orders are linked, never copied.
    createBatch(batchNumber, orderIds) {
      const number = String(batchNumber ?? '').trim()
      if (!number) throw new Error('Batch number is required')
      const ids = [...new Set((orderIds || []).filter(Boolean))]
      if (!ids.length) throw new Error('A batch needs at least one order')

      const timestamp = now()
      const id = randomUUID()
      const insertLink = db.prepare(
        'INSERT OR IGNORE INTO export_batch_orders(id, batch_id, order_id, sequence_number) VALUES (?, ?, ?, ?)'
      )

      db.exec('BEGIN')
      try {
        db.prepare(
          `INSERT INTO export_batches
             (id, batch_number, created_at, total_orders, successful_exports, failed_exports, status)
           VALUES (?, ?, ?, ?, 0, 0, 'pending')`
        ).run(id, number, timestamp, ids.length)
        ids.forEach((orderId, index) => insertLink.run(randomUUID(), id, orderId, index))
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }

      return {
        id,
        batchNumber: number,
        createdAt: timestamp,
        totalOrders: ids.length,
        successfulExports: 0,
        failedExports: 0,
        status: 'pending'
      }
    },

    // Adds orders to an existing batch. A retry of a failed run links the
    // orders it managed to save without duplicating the ones already linked.
    linkBatchOrders(batchId, orderIds) {
      const id = String(batchId ?? '').trim()
      if (!id) throw new Error('Batch id is required')
      const ids = [...new Set((orderIds || []).filter(Boolean))]
      if (!ids.length) return 0

      const insertLink = db.prepare(
        'INSERT OR IGNORE INTO export_batch_orders(id, batch_id, order_id, sequence_number) VALUES (?, ?, ?, ?)'
      )
      const nextSequence = db
        .prepare('SELECT COALESCE(MAX(sequence_number), -1) + 1 AS next FROM export_batch_orders WHERE batch_id = ?')
        .get(id).next

      db.exec('BEGIN')
      try {
        ids.forEach((orderId, index) => insertLink.run(randomUUID(), id, orderId, nextSequence + index))
        db.prepare(
          'UPDATE export_batches SET total_orders = (SELECT COUNT(*) FROM export_batch_orders WHERE batch_id = ?) WHERE id = ?'
        ).run(id, id)
        db.exec('COMMIT')
      } catch (error) {
        db.exec('ROLLBACK')
        throw error
      }

      return ids.length
    },

    listBatches(options = {}) {
      const { page = 1, pageSize = DEFAULT_PAGE_SIZE, search = '' } = options
      const offset = (page - 1) * pageSize
      const term = String(search ?? '').trim()
      // The pattern is always bound: node:sqlite rejects a named parameter the
      // statement does not use, so the search clause cannot be dropped.
      const pattern = term ? `%${term}%` : null
      const where = 'WHERE (@pattern IS NULL OR batch_number LIKE @pattern)'

      const total = db.prepare(`SELECT COUNT(*) AS count FROM export_batches ${where}`).get({ pattern }).count
      const rows = db
        .prepare(
          `SELECT * FROM export_batches ${where} ORDER BY created_at DESC LIMIT @pageSize OFFSET @offset`
        )
        .all({ pattern, pageSize, offset })

      return {
        rows: rows.map((row) => ({
          id: row.id,
          batchNumber: row.batch_number,
          createdAt: row.created_at,
          totalOrders: row.total_orders,
          successfulExports: row.successful_exports,
          failedExports: row.failed_exports,
          status: row.status
        })),
        total
      }
    },

    // The batch with its orders, in the order they were exported. The orders
    // carry their items so the previews can be written again.
    getBatch(batchId) {
      const id = String(batchId ?? '').trim()
      const batch = db.prepare('SELECT * FROM export_batches WHERE id = ?').get(id)
      if (!batch) return null

      const links = db
        .prepare('SELECT order_id FROM export_batch_orders WHERE batch_id = ? ORDER BY sequence_number ASC')
        .all(id)
      const orders = links
        .map((link) => db.prepare('SELECT * FROM orders WHERE id = ?').get(link.order_id))
        .filter(Boolean)
        .map((order) => ({
          ...order,
          items: db
            .prepare('SELECT * FROM order_items WHERE order_id = ? ORDER BY position')
            .all(order.id)
        }))

      return {
        id: batch.id,
        batchNumber: batch.batch_number,
        createdAt: batch.created_at,
        totalOrders: batch.total_orders,
        successfulExports: batch.successful_exports,
        failedExports: batch.failed_exports,
        status: batch.status,
        orders
      }
    },

    updateBatchProgress(batchId, status, successfulExports, failedExports) {
      const id = String(batchId ?? '').trim()
      if (!id) throw new Error('Batch id is required')
      if (!['pending', 'completed', 'partially_failed', 'failed'].includes(status)) {
        throw new Error('Invalid batch status')
      }
      db.prepare(
        `UPDATE export_batches
            SET status = ?, successful_exports = ?, failed_exports = ?
          WHERE id = ?`
      ).run(status, successfulExports, failedExports, id)
      return true
    },

    // Removes a batch and its links; the orders stay.
    deleteBatch(batchId) {
      const id = String(batchId ?? '').trim()
      return db.prepare('DELETE FROM export_batches WHERE id = ?').run(id).changes > 0
    },

    close() {
      db.close()
    }
  }
}
