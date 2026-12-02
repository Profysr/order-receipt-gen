// Validation for bulk order imports (.xlsx only).
//
// A row is normalized first (defaults, trimming), then checked. Normalized
// rows use the order form's field names, so they map 1:1 onto the database
// columns.
import { REQUIRED_FIELDS } from '../../../../shared/bulk-template.js'

export { REQUIRED_FIELDS }

const AMOUNT_PATTERN = /^\d+(\.\d{1,2})?$/
const TRACKING_PATTERN = /^[A-Za-z0-9]+$/
const DATE_PATTERN = /^\d{4}-\d{2}-\d{2}$/

const MAX_ROWS_PER_BATCH = 100

function requiredValue(value) {
  return String(value ?? '').trim().length > 0
}

function isValidAmount(value) {
  const text = String(value ?? '').trim()
  if (!text) return false
  return AMOUNT_PATTERN.test(text)
}

function today() {
  const date = new Date()
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

// Apply defaults and normalize a raw imported row into the app's row shape.
// Objects (the item list added by the edit modal) are kept as they are.
export function normalizeEntry(raw) {
  const entry = {}
  Object.keys(raw ?? {}).forEach((key) => {
    const value = raw[key]
    entry[key] = value && typeof value === 'object' ? value : String(value ?? '').trim()
  })

  if (!entry.orderDate) entry.orderDate = today()

  return entry
}

// Validate the whole import. Returns { valid, errors, warnings, rows, truncated }
// where rows carries validation state per row: { rowNumber, entry, errors, isValid }.
export function validateOrderImport({ headers, rows, maxRows = MAX_ROWS_PER_BATCH }) {
  const missing = REQUIRED_FIELDS.filter((field) => !headers.includes(field))
  if (missing.length > 0) {
    return {
      valid: false,
      errors: [`Missing required columns: ${missing.join(', ')}`],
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
      if (!requiredValue(entry[field])) {
        errors.push(`${field} is required`)
      }
    })

    if (!isValidAmount(entry.itemsTotal)) {
      errors.push('Items total must be a non-negative amount with up to two decimals')
    }

    if (!isValidAmount(entry.tax)) {
      errors.push('Tax must be a non-negative amount with up to two decimals')
    }

    if (!isValidAmount(entry.grandTotal)) {
      errors.push('Grand total must be a non-negative amount with up to two decimals')
    }

    if (entry.trackingNumber && !TRACKING_PATTERN.test(entry.trackingNumber)) {
      errors.push('Tracking number may only contain letters and digits')
    }

    if (!DATE_PATTERN.test(entry.orderDate)) {
      errors.push('Order date must be written as yyyy-mm-dd')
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
