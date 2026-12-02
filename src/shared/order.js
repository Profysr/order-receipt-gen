// Mapping between the SQLite row shape (snake_case) and the form shape
// (camelCase). Money is stored as integer minor units (cents) so amounts
// never drift, matching the Invoice Generator app.

export function toCents(value, field = 'Amount') {
  const text = String(value ?? '').trim()
  if (!text) return 0
  const match = /^(\d+)(?:\.(\d{1,2}))?$/.exec(text)
  if (!match) throw new Error(`${field} must be a valid amount`)
  const whole = Number(match[1])
  const fraction = Number((match[2] || '').padEnd(2, '0'))
  return whole * 100 + fraction
}

export function fromCents(cents) {
  return ((Number(cents) || 0) / 100).toFixed(2)
}

/**
 * Convert a stored order row (plus its items) into editable form values.
 */
export function orderToDraft(order) {
  if (!order) return null
  return {
    id: order.id,
    orderNumber: order.order_number || '',
    trackingNumber: order.tracking_number || '',
    orderDate: order.order_date || '',
    buyerName: order.buyer_name || '',
    shippingAddress: order.shipping_address || '',
    paymentMethod: order.payment_method || '',
    itemsTotal: fromCents(order.items_total),
    tax: fromCents(order.tax),
    grandTotal: fromCents(order.grand_total),
    items: (order.items || []).map((item) => ({
      id: item.id,
      product: item.product || '',
      quantity: item.quantity || 0,
      price: fromCents(item.price),
      productImage: item.product_image || ''
    }))
  }
}

/**
 * Convert editable form values into the payload the main process stores.
 */
export function draftToPayload(draft, id) {
  return {
    order: {
      id,
      orderNumber: draft.orderNumber || '',
      trackingNumber: draft.trackingNumber || '',
      orderDate: draft.orderDate || '',
      buyerName: draft.buyerName || '',
      shippingAddress: draft.shippingAddress || '',
      paymentMethod: draft.paymentMethod || '',
      itemsTotal: toCents(draft.itemsTotal, 'Items total'),
      tax: toCents(draft.tax, 'Tax'),
      grandTotal: toCents(draft.grandTotal, 'Grand total')
    },
    items: (draft.items || []).map((item) => ({
      product: item.product || '',
      quantity: Number(item.quantity) || 0,
      price: toCents(item.price, 'Price'),
      productImage: item.productImage || ''
    }))
  }
}

/**
 * A blank order draft for the form. `date` defaults to today in the caller.
 */
export function createEmptyDraft({ orderNumber = '', date = '' } = {}) {
  return {
    id: '',
    orderNumber,
    trackingNumber: '',
    orderDate: date,
    buyerName: '',
    shippingAddress: '',
    paymentMethod: '',
    itemsTotal: '',
    tax: '',
    grandTotal: '',
    items: [{ product: '', quantity: 1, price: '', productImage: '' }]
  }
}

export function formatMoney(cents) {
  return `$${fromCents(cents)}`
}
