import { test } from 'node:test'
import assert from 'node:assert/strict'
import {
  toCents,
  fromCents,
  computeTotals,
  computePayloadTotals,
  orderToDraft,
  draftToPayload,
  formatMoney,
  formatDate,
  formatOrderId,
  formatOrderIdInput,
  formatSku,
  formatSkuInput,
  isValidOrderId,
  isValidSku,
  createEmptyItem
} from '../src/shared/order.js'

test('toCents parses amounts without float drift', () => {
  assert.equal(toCents('73.60'), 7360)
  assert.equal(toCents('67.99'), 6799)
  assert.equal(toCents('5.6'), 560)
  assert.equal(toCents('10'), 1000)
  assert.equal(toCents(''), 0)
})

test('toCents rejects invalid amounts', () => {
  assert.throws(() => toCents('abc', 'Price'), /Price must be a valid amount/)
  assert.throws(() => toCents('1.234', 'Price'), /Price must be a valid amount/)
  assert.throws(() => toCents('-5', 'Price'), /Price must be a valid amount/)
})

test('fromCents and formatMoney render amounts', () => {
  assert.equal(fromCents(7360), '73.60')
  assert.equal(formatMoney(7360), '$73.60')
  assert.equal(formatMoney(0), '$0.00')
})

test('formatDate renders a stored date as the Amazon label', () => {
  assert.equal(formatDate('2026-10-27'), 'Tue, Oct 27, 2026')
  assert.equal(formatDate(''), '—')
  assert.equal(formatDate('not a date'), 'not a date')
})

test('formatOrderId groups 16 digits as 3-5-8 in the preview', () => {
  assert.equal(formatOrderId('1231234512345678'), '123-12345-12345678')
  assert.equal(formatOrderId('123-12345-12345678'), '123-12345-12345678')
})

test('createEmptyItem defaults transparency to true so the badge shows', () => {
  assert.equal(createEmptyItem().transparency, true)
})

test('formatOrderId passes non-16-digit values through unchanged', () => {
  assert.equal(formatOrderId('111-5182195-7461851'), '111-5182195-7461851')
  assert.equal(formatOrderId('ABC-123'), 'ABC-123')
  assert.equal(formatOrderId(''), '')
  assert.equal(formatOrderId(null), null)
})

test('isValidOrderId accepts exactly 16 digits with or without dashes', () => {
  assert.equal(isValidOrderId('1231234512345678'), true)
  assert.equal(isValidOrderId('123-12345-12345678'), true)
})

test('isValidOrderId accepts Amazon-style IDs that carry letters or dashes', () => {
  assert.equal(isValidOrderId('111-5182195-7461851'), true)
  assert.equal(isValidOrderId('VY-NQQG-83TI'), true)
})

test('isValidOrderId rejects pure-digit input that is not 16 digits', () => {
  assert.equal(isValidOrderId('12345'), false)
  assert.equal(isValidOrderId('12312345123456789'), false)
  assert.equal(isValidOrderId(''), false)
  assert.equal(isValidOrderId(null), false)
})

test('formatOrderIdInput groups the typed digits as 3-5-8 while typing', () => {
  assert.equal(formatOrderIdInput('1'), '1')
  assert.equal(formatOrderIdInput('1234'), '123-4')
  assert.equal(formatOrderIdInput('12345678'), '123-45678')
  assert.equal(formatOrderIdInput('12312345'), '123-12345')
  assert.equal(formatOrderIdInput('1231234512345678'), '123-12345-12345678')
  // Plain digits stop at 16; a longer Amazon ID keeps its own grouping.
  assert.equal(formatOrderIdInput('12312345123456789'), '123-12345-12345678')
  assert.equal(formatOrderIdInput('111-5182195-7461851'), '111-5182195-7461851')
})

test('formatSku groups a SKU as 2-4-4 in the preview', () => {
  assert.equal(formatSku('VYNQQG83TI'), 'VY-NQQG-83TI')
  assert.equal(formatSku('VY-NQQG-83TI'), 'VY-NQQG-83TI')
  assert.equal(formatSku('ABC'), 'ABC')
  assert.equal(formatSku(''), '')
})

test('formatSkuInput groups the SKU as it is typed', () => {
  assert.equal(formatSkuInput('V'), 'V')
  assert.equal(formatSkuInput('VY'), 'VY-')
  assert.equal(formatSkuInput('VYN'), 'VY-N')
  assert.equal(formatSkuInput('VYNQQG'), 'VY-NQQG-')
  assert.equal(formatSkuInput('VYNQQG83TI'), 'VY-NQQG-83TI')
  // More than 10 characters is not ours to keep.
  assert.equal(formatSkuInput('VYNQQG83TIX'), 'VY-NQQG-83TI')
})

test('isValidSku accepts 10 characters with or without dashes', () => {
  assert.equal(isValidSku('VYNQQG83TI'), true)
  assert.equal(isValidSku('VY-NQQG-83TI'), true)
  assert.equal(isValidSku('VY-NQQG83TI'), true)
})

test('isValidSku rejects a SKU that is not 10 characters', () => {
  assert.equal(isValidSku('VYNQQG83T'), false)
  assert.equal(isValidSku('VYNQQG83TIX'), false)
  assert.equal(isValidSku('VY NQQG 83TI'), false)
  assert.equal(isValidSku(''), false)
  assert.equal(isValidSku(null), false)
})

test('formatOrderIdInput leaves Amazon-style values as typed', () => {
  assert.equal(formatOrderIdInput('VY-NQQG-83TI'), 'VY-NQQG-83TI')
  assert.equal(formatOrderIdInput('111-5182195-7461851'), '111-5182195-7461851')
  assert.equal(formatOrderIdInput('123-12345-12345678'), '123-12345-12345678')
})

test('isValidOrderId accepts an order ID the user already grouped', () => {
  assert.equal(isValidOrderId('123-12345-12345678'), true)
  assert.equal(isValidOrderId('123-12345-1234567'), true)
})

test('isValidOrderId rejects values that are neither digits nor an Amazon ID', () => {
  assert.equal(isValidOrderId('abc!'), false)
  assert.equal(isValidOrderId('12 34'), false)
  assert.equal(isValidOrderId('-'), false)
})

test('the transparency choice is read back from the stored item', () => {
  const row = {
    id: 'order-1',
    order_id: '1231234512345678',
    items: [{ id: 'item-1', transparency: 0 }]
  }
  assert.equal(orderToDraft(row).items[0].transparency, false)
  assert.equal(orderToDraft({ items: [{ id: 'item-1', transparency: 1 }] }).items[0].transparency, true)
  // An item stored before the column existed keeps the badge.
  assert.equal(orderToDraft({ items: [{ id: 'item-1' }] }).items[0].transparency, true)
})

test('subtotal is quantity × unit price and refund is subtotal + tax', () => {
  const totals = computeTotals({
    tax: '5.44',
    items: [{ quantity: 2, unitPrice: '67.99' }]
  })

  assert.equal(totals.subtotal, 13598)
  assert.equal(totals.tax, 544)
  assert.equal(totals.refund, 14142)
})

test('computePayloadTotals derives the totals from the stored line items', () => {
  const items = [
    { quantity: 2, unitPrice: 2500 },
    { quantity: 1, unitPrice: 1299 }
  ]

  assert.deepEqual(computePayloadTotals({ tax: 561 }, items), {
    subtotal: 6299,
    tax: 561,
    refund: 6860
  })
})

test('computePayloadTotals ignores the totals the renderer sent', () => {
  const totals = computePayloadTotals({ tax: 100, subtotal: 999999, refund: 999999 }, [
    { quantity: 1, unitPrice: 2500 }
  ])

  assert.equal(totals.subtotal, 2500)
  assert.equal(totals.refund, 2600)
})

test('draftToPayload converts form values to cents', () => {
  const payload = draftToPayload(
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
      tax: '5.44',
      items: [
        {
          productName: 'Mouse',
          asin: 'B0GGJHDKN2',
          sku: 'VY-NQQG-83TI',
          orderItemId: '173396920676201',
          quantity: 2,
          unitPrice: '25.00',
          productImage: 'images/abc.jpg',
          transparency: false
        }
      ]
    },
    'order-1'
  )

  assert.equal(payload.order.id, 'order-1')
  assert.equal(payload.order.orderId, '111-5182195-7461851')
  assert.equal(payload.order.destState, 'WA')
  assert.equal(payload.order.subtotal, 5000)
  assert.equal(payload.order.tax, 544)
  assert.equal(payload.order.refund, 5544)
  assert.equal(payload.items[0].unitPrice, 2500)
  assert.equal(payload.items[0].quantity, 2)
  assert.equal(payload.items[0].asin, 'B0GGJHDKN2')
  assert.equal(payload.items[0].productImage, 'images/abc.jpg')
  assert.equal(payload.items[0].transparency, false)
})

test('orderToDraft maps a database row back to form values', () => {
  const draft = orderToDraft({
    id: 'order-1',
    order_id: '111-5182195-7461851',
    sender_name: 'EPIC TRADINGS LLC',
    sender_zip: '30253-5029',
    shipping_date: '2026-10-27',
    expected_delivery: '2026-11-04',
    purchase_date: '2026-10-26',
    customer_name: 'Corrie MacAllister',
    dest_street: 'Loon Lake',
    dest_state: 'WA',
    dest_zip: '99148-9625',
    shipping_service: 'USPS Priority Mail',
    tracking_id: '9201990367007536409945',
    tax: 544,
    items: [
      {
        id: 'item-1',
        product_name: 'Mouse',
        asin: 'B0GGJHDKN2',
        sku: 'VY-NQQG-83TI',
        order_item_id: '173396920676201',
        quantity: 2,
        unit_price: 2500,
        product_image: 'images/abc.jpg'
      }
    ]
  })

  assert.equal(draft.orderId, '111-5182195-7461851')
  assert.equal(draft.senderZip, '30253-5029')
  assert.equal(draft.shippingDate, '2026-10-27')
  assert.equal(draft.expectedDelivery, '2026-11-04')
  assert.equal(draft.purchaseDate, '2026-10-26')
  assert.equal(draft.customerName, 'Corrie MacAllister')
  assert.equal(draft.destStreet, 'Loon Lake')
  assert.equal(draft.destState, 'WA')
  assert.equal(draft.destZip, '99148-9625')
  assert.equal(draft.shippingService, 'USPS Priority Mail')
  assert.equal(draft.trackingId, '9201990367007536409945')
  assert.equal(draft.tax, '5.44')
  assert.equal(draft.items[0].productName, 'Mouse')
  assert.equal(draft.items[0].asin, 'B0GGJHDKN2')
  assert.equal(draft.items[0].sku, 'VY-NQQG-83TI')
  assert.equal(draft.items[0].orderItemId, '173396920676201')
  assert.equal(draft.items[0].unitPrice, '25.00')
  assert.equal(draft.items[0].productImage, 'images/abc.jpg')
  // A stored row without a transparency column defaults to showing the badge.
  assert.equal(draft.items[0].transparency, true)
})

test('a draft round-trips through the payload without losing data', () => {
  const original = {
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
    tax: '5.44',
    items: [
      {
        productName: 'Mouse',
        asin: 'B0GGJHDKN2',
        sku: 'VY-NQQG-83TI',
        orderItemId: '173396920676201',
        quantity: 2,
        unitPrice: '25.00',
        productImage: 'images/abc.jpg'
      }
    ]
  }

  const payload = draftToPayload(original, 'id-1')

  // Simulate what SQLite hands back: snake_case columns, cents.
  const row = {
    id: 'id-1',
    order_id: payload.order.orderId,
    sender_name: payload.order.senderName,
    sender_zip: payload.order.senderZip,
    shipping_date: payload.order.shippingDate,
    expected_delivery: payload.order.expectedDelivery,
    purchase_date: payload.order.purchaseDate,
    customer_name: payload.order.customerName,
    dest_street: payload.order.destStreet,
    dest_state: payload.order.destState,
    dest_zip: payload.order.destZip,
    shipping_service: payload.order.shippingService,
    tracking_id: payload.order.trackingId,
    subtotal: payload.order.subtotal,
    tax: payload.order.tax,
    refund: payload.order.refund,
    items: payload.items.map((item) => ({
      id: 'i',
      product_name: item.productName,
      asin: item.asin,
      sku: item.sku,
      order_item_id: item.orderItemId,
      quantity: item.quantity,
      unit_price: item.unitPrice,
      product_image: item.productImage
    }))
  }

  const draft = orderToDraft(row)
  assert.deepEqual(draft.items[0], {
    id: 'i',
    productImage: 'images/abc.jpg',
    productName: 'Mouse',
    asin: 'B0GGJHDKN2',
    sku: 'VY-NQQG-83TI',
    orderItemId: '173396920676201',
    quantity: 2,
    unitPrice: '25.00',
    transparency: true
  })
  assert.equal(draft.orderId, original.orderId)
  assert.equal(draft.destState, original.destState)
  assert.equal(draft.tax, original.tax)
})
