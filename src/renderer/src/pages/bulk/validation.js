// Validation for bulk order imports (.xlsx only).
//
// A row is normalized first (defaults, trimming, folding the item columns
// into the single item of the order), then checked. Normalized rows use the
// order form's field names, so they map 1:1 onto the database columns.
import {
  ITEM_FIELDS,
  KEY_TO_HEADER,
  MAX_ROWS_PER_BATCH,
  REQUIRED_FIELDS
} from '../../../../shared/bulk-template.js'
import { TRACKING_MAX_LENGTH, isValidOrderId, isValidSku } from '../../../../shared/order.js'
import { US_STATE_OPTIONS } from '../../../../shared/us-states.js'

export { REQUIRED_FIELDS }

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/
const TRACKING_PATTERN = /^[A-Za-z0-9]+$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/
const QUANTITY_PATTERN = /^\d+$/

function requiredValue(value) {
  return String(value ?? '').trim().length > 0
}

function isValidAmount(value) {
  const text = String(value ?? '').trim()
  if (!text) return false
  return AMOUNT_PATTERN.test(text)
}

// The item columns live on the row itself; the draft keeps the single item
// in `items[0]`.
function fieldValue(entry, field) {
  if (ITEM_FIELDS.includes(field)) return entry?.items?.[0]?.[field]
  return entry?.[field]
}

// Normalize a raw imported row into the app's row shape. Rows that already
// carry an item (edited in the form modal) are kept as is.
export function normalizeEntry(raw) {
  const entry = {}
  Object.keys(raw ?? {}).forEach((key) => {
    const value = raw[key]
    entry[key] = value && typeof value === 'object' ? value : String(value ?? '').trim()
  })

  if (!Array.isArray(entry.items) || entry.items.length === 0) {
    const item = { productImage: '' }
    ITEM_FIELDS.forEach((field) => {
      item[field] = entry[field] ?? ''
      delete entry[field]
    })
    entry.items = [item]
  }

  return entry
}

// Validate the whole import. Returns { valid, errors, warnings, rows, truncated }
// where rows carries validation state per row: { rowNumber, entry, errors, isValid }.
export function validateOrderImport({ headers, rows, maxRows = MAX_ROWS_PER_BATCH }) {
  const missing = REQUIRED_FIELDS.filter((field) => !headers.includes(field))
  if (missing.length > 0) {
    // The user reads the sheet, so the missing columns are named the way
    // they are labelled there.
    const labels = missing.map((field) => KEY_TO_HEADER.get(field) ?? field)
    return {
      valid: false,
      errors: [`Missing required columns: ${labels.join(', ')}`],
      warnings: [],
      headers,
      rows: [],
      truncated: false
    }
  }

  // Enforce a per-batch row cap so very large files don't block the UI.
  let truncated = false
  let limitedRows = rows
  if (rows.length > maxRows) {
    truncated = true
    limitedRows = rows.slice(0, maxRows)
  }

  const results = limitedRows.map((rawRow, index) => {
    const entry = normalizeEntry(rawRow)
    const errors = []

    REQUIRED_FIELDS.forEach((field) => {
      if (!requiredValue(fieldValue(entry, field))) {
        errors.push(`${KEY_TO_HEADER.get(field) ?? field} is required`)
      }
    })

    if (!isValidAmount(fieldValue(entry, 'unitPrice'))) {
      errors.push('Unit price must be a non-negative amount with up to two decimals')
    }

    if (!isValidAmount(entry.tax)) {
      errors.push('Tax must be a non-negative amount with up to two decimals')
    }

    const quantity = String(fieldValue(entry, 'quantity') ?? '').trim()
    if (quantity && (!QUANTITY_PATTERN.test(quantity) || Number(quantity) < 1)) {
      errors.push('Quantity must be a whole number of 1 or more')
    }

    if (entry.trackingId && !TRACKING_PATTERN.test(entry.trackingId)) {
      errors.push('Tracking ID may only contain letters and digits')
    }

    if (entry.trackingId && entry.trackingId.length > TRACKING_MAX_LENGTH) {
      errors.push(`Tracking ID must be ${TRACKING_MAX_LENGTH} characters or fewer`)
    }

    const orderId = fieldValue(entry, 'orderId')
    if (orderId && !isValidOrderId(orderId)) {
      errors.push(
        'Order ID must be 16 digits (e.g. 123-12345-12345678) or an Amazon ID (e.g. VY-NQQG-83TI)'
      )
    }

    const sku = fieldValue(entry, 'sku')
    if (sku && !isValidSku(sku)) {
      errors.push('SKU must be 10 characters (e.g. VY-NQQG-83TI)')
    }

    if (!DATE_PATTERN.test(entry.purchaseDate)) {
      errors.push('Purchase date must be written as yyyy-mm-dd')
    }

    ;['shippingDate', 'expectedDelivery'].forEach((field) => {
      if (entry[field] && !DATE_PATTERN.test(entry[field])) {
        errors.push(`${KEY_TO_HEADER.get(field) ?? field} must be written as yyyy-mm-dd`)
      }
    })

    if (entry.destState && !US_STATE_OPTIONS.some((o) => o.value === String(entry.destState).toUpperCase())) {
      errors.push('Customer state must be a two-letter US state code')
    }

    return {
      rowNumber: index + 2, // header is row 1
      entry,
      errors,
      isValid: errors.length === 0
    }
  })

  const hasErrors = results.some((r) => !r.isValid)
  const warnings = []
  if (truncated) {
    warnings.push(
      `File has ${rows.length} entries; only the first ${maxRows} are kept for this batch.`
    )
  }

  return {
    valid: !hasErrors,
    errors: [],
    warnings,
    headers,
    rows: results,
    truncated
  }
}
