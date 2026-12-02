// Mapping between the SQLite row shape (snake_case) and the form shape
// (camelCase). Money is stored as integer minor units (cents) so amounts
// never drift, matching the Invoice Generator app.

// Sender name shown in the Amazon-style preview header and the "Ship from" line.
export const DEFAULT_SENDER_NAME = 'EPIC TRADINGS LLC'

// Dropdown options for the order form.
export const US_STATES = [
  'AL', 'AK', 'AZ', 'AR', 'CA', 'CO', 'CT', 'DE', 'DC', 'FL', 'GA', 'HI', 'ID', 'IL', 'IN',
  'IA', 'KS', 'KY', 'LA', 'ME', 'MD', 'MA', 'MI', 'MN', 'MS', 'MO', 'MT', 'NE', 'NV', 'NH',
  'NJ', 'NM', 'NY', 'NC', 'ND', 'OH', 'OK', 'OR', 'PA', 'RI', 'SC', 'SD', 'TN', 'TX', 'UT',
  'VT', 'VA', 'WA', 'WV', 'WI', 'WY'
]

export const SHIPPING_SERVICES = [
  'Standard',
  'USPS Priority Mail',
  'USPS Priority Mail Express',
  'USPS Ground Advantage',
  'UPS Ground',
  'UPS 2nd Day Air',
  'UPS Next Day Air',
  'UPS Surepost',
  'FedEx Home Delivery',
  'FedEx 2Day',
  'FedEx Express Saver',
  'DHL Express Worldwide',
  'International Priority',
  'International Economy'
]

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

function safeCents(value) {
  try {
    return toCents(value)
  } catch {
    return 0
  }
}

/**
 * Subtotal of a single item in cents: quantity × unit price.
 */
export function itemSubtotal(item) {
  return safeCents(item?.unitPrice) * (Number(item?.quantity) || 0)
}

/**
 * Order totals in cents: subtotal = quantity × unit price, refund = subtotal + tax.
 */
export function computeTotals(draft) {
  const items = draft?.items ?? []
  const subtotal = items.reduce((sum, item) => sum + itemSubtotal(item), 0)
  const tax = safeCents(draft?.tax)
  return { subtotal, tax, refund: subtotal + tax }
}

/**
 * A blank order item. An order carries a single item.
 */
export function createEmptyItem() {
  return {
    productImage: '',
    productName: '',
    asin: '',
    sku: '',
    orderItemId: '',
    quantity: 1,
    unitPrice: ''
  }
}

/**
 * Convert a stored order row (plus its items) into editable form values.
 */
export function orderToDraft(order) {
  if (!order) return null
  const items = (order.items || []).map((item) => ({
    id: item.id,
    productImage: item.product_image || '',
    productName: item.product_name || '',
    asin: item.asin || '',
    sku: item.sku || '',
    orderItemId: item.order_item_id || '',
    quantity: item.quantity || 0,
    unitPrice: fromCents(item.unit_price)
  }))

  return {
    id: order.id,
    orderId: order.order_id || '',
    senderName: order.sender_name || DEFAULT_SENDER_NAME,
    senderZip: order.sender_zip || '',
    shippingDate: order.shipping_date || '',
    expectedDelivery: order.expected_delivery || '',
    purchaseDate: order.purchase_date || '',
    customerName: order.customer_name || '',
    destStreet: order.dest_street || '',
    destState: order.dest_state || '',
    destZip: order.dest_zip || '',
    shippingService: order.shipping_service || '',
    trackingId: order.tracking_id || '',
    tax: fromCents(order.tax),
    items: items.length ? items : [createEmptyItem()]
  }
}

/**
 * Convert editable form values into the payload the main process stores.
 */
export function draftToPayload(draft, id) {
  const totals = computeTotals(draft)
  return {
    order: {
      id,
      orderId: draft.orderId || '',
      senderName: draft.senderName || '',
      senderZip: draft.senderZip || '',
      shippingDate: draft.shippingDate || '',
      expectedDelivery: draft.expectedDelivery || '',
      purchaseDate: draft.purchaseDate || '',
      customerName: draft.customerName || '',
      destStreet: draft.destStreet || '',
      destState: draft.destState || '',
      destZip: draft.destZip || '',
      shippingService: draft.shippingService || '',
      trackingId: draft.trackingId || '',
      subtotal: totals.subtotal,
      tax: totals.tax,
      refund: totals.refund
    },
    items: (draft.items || []).map((item) => ({
      productName: item.productName || '',
      asin: item.asin || '',
      sku: item.sku || '',
      orderItemId: item.orderItemId || '',
      quantity: Number(item.quantity) || 0,
      unitPrice: toCents(item.unitPrice, 'Unit price'),
      productImage: item.productImage || ''
    }))
  }
}

/**
 * A blank order draft for the form. `date` defaults to today in the caller.
 */
export function createEmptyDraft({ orderId = '', date = '' } = {}) {
  return {
    id: '',
    orderId,
    senderName: DEFAULT_SENDER_NAME,
    senderZip: '',
    shippingDate: '',
    expectedDelivery: '',
    purchaseDate: date,
    customerName: '',
    destStreet: '',
    destState: '',
    destZip: '',
    shippingService: '',
    trackingId: '',
    tax: '',
    items: [createEmptyItem()]
  }
}

export function formatMoney(cents) {
  return `$${fromCents(cents)}`
}
