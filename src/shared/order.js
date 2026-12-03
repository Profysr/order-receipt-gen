// Mapping between the SQLite row shape (snake_case) and the form shape (camelCase). Money is stored as integer minor units (cents) so amounts never drift, matching the Invoice Generator app.

// Sender name shown in the Amazon-style preview header and the "Ship from" line.
export const DEFAULT_SENDER_NAME = 'EPIC TRADINGS LLC'

export const SHIPPING_SERVICES = [
  'USPS Priority Mail',
  'USPS Ground Advantage'
]

// Tracking IDs are at most 32 characters (UPS "1Z…" and USPS 22-digit numbers
// both fit). The form cuts longer input off; the importer rejects it.
export const TRACKING_MAX_LENGTH = 32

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
 * Order totals for the payload shape, where the money is already in cents.
 * The main process derives the totals with this instead of trusting the ones
 * the renderer sent, so the stored totals always match the stored line items.
 */
export function computePayloadTotals(order, items) {
  const subtotal = (items || []).reduce(
    (sum, item) => sum + (Number(item?.quantity) || 0) * (Number(item?.unitPrice) || 0),
    0
  )
  const tax = Number(order?.tax) || 0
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
    unitPrice: '',
    transparency: true
  }
}

/**
 * Convert a stored order row (plus its items) into editable form values.
 * `productImage` is the relative path of the image file, e.g. "images/<uuid>.jpg".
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
    unitPrice: fromCents(item.unit_price),
    transparency: item.transparency ?? true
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
 * The image is passed on as the relative path the main process returned.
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
      productImage: item.productImage || '',
      transparency: item.transparency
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

// Order ID / SKU pattern: exactly 16 digits, shown in the preview grouped as
// 3-5-8 with dashes, e.g. 1231234512345678 → 123-12345-12345678. Values that
// aren't 16 digits (already-formatted Amazon IDs, letters, etc.) pass through
// unchanged so existing orders are never re-formatted or rejected by the view.
export const ORDER_ID_DIGITS = 16

export function formatOrderId(value) {
  const digits = String(value ?? '').replace(/\D/g, '')
  if (digits.length !== ORDER_ID_DIGITS) return value
  return `${digits.slice(0, 3)}-${digits.slice(3, 8)}-${digits.slice(8)}`
}

export function isValidOrderId(value) {
  const text = String(value ?? '').trim()
  if (!text) return false
  const digits = text.replace(/\D/g, '')
  // Real Amazon IDs/SKUs carry letters and dashes (e.g. VY-NQQG-83TI), so a
  // value that isn't purely digits is accepted as entered.
  if (digits.length !== text.length) return true
  // Purely digit input must be exactly 16 digits to format as 3-5-8.
  return digits.length === ORDER_ID_DIGITS
}

/**
 * Format a stored yyyy-mm-dd date as Amazon's "Mon, Oct 27, 2026" label.
 */
export function formatDate(value) {
  const text = String(value ?? '').trim()
  if (!text) return '—'
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text)
  if (!match) return text
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}
