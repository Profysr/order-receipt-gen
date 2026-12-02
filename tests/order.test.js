import { test } from 'node:test'
import assert from 'node:assert/strict'
import { toCents, fromCents, orderToDraft, draftToPayload, formatMoney } from '../src/shared/order.js'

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

test('draftToPayload converts form values to cents', () => {
  const payload = draftToPayload(
    {
      orderNumber: '113-1',
      trackingNumber: '1Z9',
      orderDate: '2026-12-02',
      buyerName: 'Danielle',
      shippingAddress: '123 Main St',
      paymentMethod: 'Credit card',
      itemsTotal: '67.99',
      tax: '5.61',
      grandTotal: '73.60',
      items: [{ product: 'Mouse', quantity: 2, price: '25.00', productImage: 'data:image/png;base64,AAA' }]
    },
    'order-1'
  )

  assert.equal(payload.order.id, 'order-1')
  assert.equal(payload.order.itemsTotal, 6799)
  assert.equal(payload.order.tax, 561)
  assert.equal(payload.order.grandTotal, 7360)
  assert.equal(payload.items[0].price, 2500)
  assert.equal(payload.items[0].quantity, 2)
  assert.equal(payload.items[0].productImage, 'data:image/png;base64,AAA')
})

test('orderToDraft maps a database row back to form values', () => {
  const draft = orderToDraft({
    id: 'order-1',
    order_number: '113-1',
    tracking_number: '1Z9',
    order_date: '2026-12-02',
    buyer_name: 'Danielle',
    shipping_address: '123 Main St',
    payment_method: 'Credit card',
    items_total: 6799,
    tax: 561,
    grand_total: 7360,
    items: [
      {
        id: 'item-1',
        product: 'Mouse',
        quantity: 2,
        price: 2500,
        product_image: 'data:image/png;base64,AAA'
      }
    ]
  })

  assert.equal(draft.orderNumber, '113-1')
  assert.equal(draft.trackingNumber, '1Z9')
  assert.equal(draft.orderDate, '2026-12-02')
  assert.equal(draft.buyerName, 'Danielle')
  assert.equal(draft.shippingAddress, '123 Main St')
  assert.equal(draft.paymentMethod, 'Credit card')
  assert.equal(draft.itemsTotal, '67.99')
  assert.equal(draft.tax, '5.61')
  assert.equal(draft.grandTotal, '73.60')
  assert.equal(draft.items[0].product, 'Mouse')
  assert.equal(draft.items[0].price, '25.00')
  assert.equal(draft.items[0].productImage, 'data:image/png;base64,AAA')
})

test('a draft round-trips through the payload without losing data', () => {
  const original = {
    orderNumber: '113-1',
    trackingNumber: '1Z9',
    orderDate: '2026-12-02',
    buyerName: 'Danielle',
    shippingAddress: '123 Main St',
    paymentMethod: 'Credit card',
    itemsTotal: '67.99',
    tax: '5.61',
    grandTotal: '73.60',
    items: [{ product: 'Mouse', quantity: 2, price: '25.00', productImage: 'img' }]
  }

  const payload = draftToPayload(original, 'id-1')

  // Simulate what SQLite hands back: snake_case columns, cents.
  const row = {
    id: 'id-1',
    order_number: payload.order.orderNumber,
    tracking_number: payload.order.trackingNumber,
    order_date: payload.order.orderDate,
    buyer_name: payload.order.buyerName,
    shipping_address: payload.order.shippingAddress,
    payment_method: payload.order.paymentMethod,
    items_total: payload.order.itemsTotal,
    tax: payload.order.tax,
    grand_total: payload.order.grandTotal,
    items: payload.items.map((item) => ({
      id: 'i',
      product: item.product,
      quantity: item.quantity,
      price: item.price,
      product_image: item.productImage
    }))
  }

  const draft = orderToDraft(row)
  assert.deepEqual(
    {
      product: draft.items[0].product,
      quantity: draft.items[0].quantity,
      price: draft.items[0].price,
      productImage: draft.items[0].productImage
    },
    original.items[0]
  )
  assert.equal(draft.itemsTotal, original.itemsTotal)
  assert.equal(draft.grandTotal, original.grandTotal)
})
