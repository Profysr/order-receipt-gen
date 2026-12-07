import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  BULK_TEMPLATE_COLUMNS,
  BULK_TEMPLATE_HEADERS,
  BULK_TEMPLATE_KEYS,
  ITEM_FIELDS,
  MAX_ROWS_PER_BATCH,
  REQUIRED_FIELDS,
  columnKeyFor
} from '../src/shared/bulk-template.js'
import { TRACKING_MAX_LENGTH } from '../src/shared/order.js'
import { validateOrderImport } from '../src/renderer/src/pages/bulk/validation.js'
import { importProductImages } from '../src/renderer/src/pages/bulk/productImages.js'
import { buildTemplateWorkbook, parseSpreadsheet } from '../src/main/spreadsheet.js'

function sampleRow(overrides = {}) {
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
    trackingId: '9201990367007536409945',
    productImage: 'xyz.png',
    productName: 'French Avenue Liquid Brunet',
    asin: 'B0GGJHDKN2',
    sku: 'VY-NQQG-83TI',
    orderItemId: '173396920676201',
    quantity: '1',
    unitPrice: '67.99',
    tax: '5.44',
    ...overrides
  }
}

test('the template holds every field of the order form and all of them are required', () => {
  assert.equal(REQUIRED_FIELDS.length, 20)
  assert.equal(REQUIRED_FIELDS.length, BULK_TEMPLATE_HEADERS.length)
  assert.ok(REQUIRED_FIELDS.includes('productImage'))
  assert.ok(ITEM_FIELDS.includes('productImage'))
})

test('the product image column asks for a file name from the bulk images folder', () => {
  const column = BULK_TEMPLATE_COLUMNS.find((item) => item.key === 'productImage')
  assert.equal(column.example(), 'xyz.png')
  assert.match(column.note, /bulk images folder/)
})

test('the sheet shows friendly labels and the app keeps its own field names', () => {
  assert.deepEqual(BULK_TEMPLATE_HEADERS, [
    'Order ID',
    'Store Name',
    'Store Zip Code',
    'Shipping Date',
    'Expected Delivery Date',
    'Purchase Date',
    'Customer Name',
    'Customer Street Address',
    'Customer State',
    'Customer Zip Code',
    'Shipping Service',
    'Tracking ID',
    'Product Image',
    'Product Name',
    'ASIN',
    'SKU',
    'Order Item ID',
    'Quantity',
    'Unit Price',
    'Tax'
  ])
  assert.deepEqual(BULK_TEMPLATE_KEYS, REQUIRED_FIELDS)
  assert.equal(columnKeyFor('Tracking ID'), 'trackingId')
  assert.equal(columnKeyFor('  tracking id  '), 'trackingId')
  assert.equal(columnKeyFor('Some Other Column'), 'Some Other Column')
})

test('the generated template has the header only, so it imports no made-up order', async () => {
  const workbook = buildTemplateWorkbook()
  const parsed = await parseSpreadsheet(await workbook.xlsx.writeBuffer())
  assert.deepEqual(parsed.headers, BULK_TEMPLATE_KEYS)
  assert.equal(parsed.rows.length, 0)
})

test('a renamed header is imported under the app’s own field name', async () => {
  const workbook = buildTemplateWorkbook()
  const sheet = workbook.getWorksheet('Orders')
  const row = sheet.getRow(2)
  BULK_TEMPLATE_COLUMNS.forEach((column, index) => {
    row.getCell(index + 1).value = column.example()
  })
  const parsed = await parseSpreadsheet(await workbook.xlsx.writeBuffer())
  assert.equal(parsed.rows.length, 1)
  assert.equal(parsed.rows[0].trackingId, '9201990367007536409945')
  assert.equal(parsed.rows[0].senderName, 'EPIC TRADINGS LLC')
  assert.equal(parsed.rows[0].destZip, '99148-9625')
})

test('the sheet guards exactly the rows the importer keeps', () => {
  const workbook = buildTemplateWorkbook()
  const sheet = workbook.getWorksheet('Orders')
  const ranges = Object.keys(sheet.dataValidations.model)
  assert.ok(ranges.length > 0)
  ranges.forEach((range) => {
    const last = Number(range.split(':')[1].replace(/[A-Z]/g, ''))
    assert.equal(last, MAX_ROWS_PER_BATCH + 1)
  })
})

test('a row without a product image is invalid', () => {
  const row = sampleRow()
  delete row.productImage
  const result = validateOrderImport({ headers: BULK_TEMPLATE_KEYS, rows: [row] })
  assert.equal(result.rows[0].isValid, false)
  assert.ok(result.rows[0].errors.some((error) => error.includes('Product Image')))
})

test('a missing column is named the way the sheet labels it', () => {
  const result = validateOrderImport({
    headers: BULK_TEMPLATE_KEYS.filter((key) => key !== 'trackingId'),
    rows: []
  })
  assert.equal(result.valid, false)
  assert.deepEqual(result.errors, ['Missing required columns: Tracking ID'])
})

test('the product image file name moves into the item of the order', () => {
  const result = validateOrderImport({
    headers: BULK_TEMPLATE_KEYS,
    rows: [sampleRow()]
  })
  assert.equal(result.rows[0].entry.items[0].productImage, 'xyz.png')
  assert.equal(result.rows[0].entry.productImage, undefined)
})

test('a missing bulk image marks its row with an error', async () => {
  const row = {
    entry: { items: [{ productImage: 'missing.png' }] },
    errors: [],
    isValid: true
  }
  const api = {
    readBulkImage: async () => {
      throw new Error('Image file not found in the bulk images folder: missing.png')
    }
  }

  await importProductImages([row], api)
  assert.equal(row.isValid, false)
  assert.equal(row.entry.items[0].productImage, '')
  assert.ok(row.errors.some((error) => error.includes('missing.png')))
})

test('a tracking ID of 32 characters is accepted and a longer one is not', () => {
  const ok = validateOrderImport({
    headers: BULK_TEMPLATE_KEYS,
    rows: [sampleRow({ trackingId: '1'.repeat(TRACKING_MAX_LENGTH) })]
  })
  assert.equal(ok.rows[0].isValid, true)

  const tooLong = validateOrderImport({
    headers: BULK_TEMPLATE_KEYS,
    rows: [sampleRow({ trackingId: '1'.repeat(TRACKING_MAX_LENGTH + 1) })]
  })
  assert.equal(tooLong.rows[0].isValid, false)
  assert.ok(tooLong.rows[0].errors.some((error) => error.includes('32 characters or fewer')))
})

test('the order ID and the SKU are reported one by one', () => {
  const result = validateOrderImport({
    headers: BULK_TEMPLATE_KEYS,
    rows: [sampleRow({ orderId: '12345', sku: '12' })]
  })
  assert.equal(result.rows[0].isValid, false)
  assert.ok(result.rows[0].errors.some((error) => error.startsWith('Order ID')))
  assert.ok(result.rows[0].errors.some((error) => error.startsWith('SKU')))
})

test('a row with 16 digits or an Amazon ID is accepted', () => {
  const digits = validateOrderImport({
    headers: BULK_TEMPLATE_KEYS,
    rows: [sampleRow({ orderId: '1231234512345678', sku: 'VYNQQG83TI' })]
  })
  assert.equal(digits.rows[0].isValid, true)

  const amazon = validateOrderImport({
    headers: BULK_TEMPLATE_KEYS,
    rows: [sampleRow({ orderId: '123-12345-12345678', sku: 'VY-NQQG-83TI' })]
  })
  assert.equal(amazon.rows[0].isValid, true)
})
