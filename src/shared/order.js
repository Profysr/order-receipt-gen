// Mapping between the SQLite row shape (snake_case) and the form shape (camelCase). Money is stored as integer minor units (cents) so amounts never drift, matching the Invoice Generator app.

// Sender name shown in the Amazon-style preview header and the "Ship from" line.
export const DEFAULT_SENDER_NAME = 'EPIC TRADINGS LLC'

export const SHIPPING_SERVICES = [
  'USPS Priority Mail',
  'USPS Ground Advantage'
]

// Tracking numbers are letters and digits; carriers also use dashes and
// spaces (e.g. "1Z-999-AA1-0123-4567-84" or "9400 1118 9956 0000 0000 00").
// There is no length limit: a pasted number is kept as it was given.
const TRACKING_DISALLOWED = /[^A-Za-z0-9 -]/g

export const TRACKING_PATTERN = /^[A-Za-z0-9 -]+$/

/**
 * Drop the characters a tracking number cannot hold, and nothing else.
 */
export function cleanTrackingId(value) {
  return String(value ?? '').replace(TRACKING_DISALLOWED, '')
}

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
    transparency: item.transparency == null ? true : Boolean(item.transparency)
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

// Order ID / SKU pattern: exactly 16 digits, shown grouped as 3-5-8 with
// dashes, e.g. 1231234512345678 → 123-12345-12345678. Amazon-style values
// (letters/dashes, e.g. VY-NQQG-83TI or 111-5182195-7461851) are kept as
// entered so real order data is never rewritten.
export const ORDER_ID_DIGITS = 16

// A SKU is 10 alphanumeric characters, shown grouped as 2-4-4,
// e.g. VYNQQG83TI → VY-NQQG-83TI.
export const SKU_CHARS = 10

// Groups digits as 3-5-8; a partial value is grouped as far as it goes.
function groupOrderIdDigits(digits) {
  if (digits.length <= 3) return digits
  if (digits.length <= 8) return `${digits.slice(0, 3)}-${digits.slice(3)}`
  return `${digits.slice(0, 3)}-${digits.slice(3, 8)}-${digits.slice(8)}`
}

// Preview display: a plain 16-digit value is grouped as 3-5-8. Everything
// else (already grouped, Amazon-style, shorter) is shown exactly as entered.
export function formatOrderId(value) {
  const text = String(value ?? '').trim()
  if (!/^\d+$/.test(text) || text.length !== ORDER_ID_DIGITS) return value
  return groupOrderIdDigits(text)
}

// Input display while typing: digits are grouped as 3-5-8 as they are
// entered; Amazon-style values are left as typed.
export function formatOrderIdInput(value) {
  const text = String(value ?? '')
  if (/[^0-9-]/.test(text)) return text
  const digits = text.replace(/-/g, '')
  // A longer Amazon order ID keeps its own grouping; plain digits stop at 16.
  if (text.includes('-') && digits.length > ORDER_ID_DIGITS) return text
  return groupOrderIdDigits(digits.slice(0, ORDER_ID_DIGITS))
}

// Groups 10 SKU characters as 2-4-4. Like the order ID, a dash only sits
// between two groups, so deleting a character takes its dash with it.
function groupSkuChars(chars) {
  if (chars.length <= 2) return chars
  if (chars.length <= 6) return `${chars.slice(0, 2)}-${chars.slice(2)}`
  return `${chars.slice(0, 2)}-${chars.slice(2, 6)}-${chars.slice(6)}`
}

// Preview display: a 10-character SKU is grouped as 2-4-4; anything else is
// shown as entered.
export function formatSku(value) {
  const text = String(value ?? '').trim()
  if (!/^[A-Za-z0-9-]+$/.test(text)) return value
  const chars = text.replace(/-/g, '')
  if (chars.length !== SKU_CHARS) return value
  return groupSkuChars(chars)
}

// Input display while typing: the SKU is grouped as 2-4-4 as it is entered.
export function formatSkuInput(value) {
  const chars = String(value ?? '')
    .replace(/[^A-Za-z0-9]/g, '')
    .slice(0, SKU_CHARS)
  return groupSkuChars(chars)
}

// An Amazon-style ID/SKU: groups of letters/digits joined by dashes, e.g.
// VY-NQQG-83TI or 111-5182195-7461851.
const AMAZON_ID_PATTERN = /^(?=.*[A-Za-z-])[A-Za-z0-9]+(?:-[A-Za-z0-9]+)*$/

export function isValidOrderId(value) {
  const text = String(value ?? '').trim()
  if (!text) return false
  // Purely digit input must be exactly 16 digits to format as 3-5-8.
  if (/^\d+$/.test(text)) return text.length === ORDER_ID_DIGITS
  // Grouped and Amazon-style values are accepted as entered.
  return AMAZON_ID_PATTERN.test(text)
}

// A SKU is 10 alphanumeric characters; the dashes are optional.
export function isValidSku(value) {
  const text = String(value ?? '').trim()
  if (!text || !/^[A-Za-z0-9-]+$/.test(text)) return false
  return text.replace(/-/g, '').length === SKU_CHARS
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
