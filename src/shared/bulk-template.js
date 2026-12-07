// Column spec for the bulk order import file.
//
// Single source of truth for: the generated .xlsx template, the importer's
// column checks, and the bulk preview table. The app and the spreadsheet can
// therefore never drift apart.
//
// Every column has two names:
//   header - the label shown in the spreadsheet (e.g. "Tracking ID")
//   key    - the app's internal field name (e.g. "trackingId")
// Only the spreadsheet-facing layer deals with the label; the importer
// translates it back to the key, so the form, validation, the database and
// the export keep using the internal names.
//
// Every field of the order form is required, so every column is required too.
// The item columns describe the single item of an order.
import { SHIPPING_SERVICES } from './order.js'
import { US_STATE_OPTIONS } from './us-states.js'

// How many rows one import keeps. The template only guards this many rows
// with Excel's own validation, so the sheet and the importer agree.
export const MAX_ROWS_PER_BATCH = 500

export const BULK_TEMPLATE_COLUMNS = [
  {
    header: 'Order ID',
    key: 'orderId',
    width: 22,
    text: true,
    required: true,
    note: 'Order ID, e.g. 111-123456-12345678.',
    example: () => '111-123456-12345678'
  },
  {
    header: 'Store Name',
    key: 'senderName',
    width: 24,
    text: true,
    required: true,
    note: 'Store Name.',
    example: () => 'EPIC TRADINGS LLC'
  },
  {
    header: 'Store Zip Code',
    key: 'senderZip',
    width: 16,
    text: true,
    required: true,
    note: 'Store Zip Code, e.g. 30253 or 30253-5029.',
    example: () => '30253-5029'
  },
  {
    header: 'Shipping Date',
    key: 'shippingDate',
    width: 14,
    numFmt: 'yyyy-mm-dd',
    required: true,
    note: 'Shipping Date (yyyy-mm-dd).',
    example: () => new Date()
  },
  {
    header: 'Expected Delivery Date',
    key: 'expectedDelivery',
    width: 24,
    numFmt: 'yyyy-mm-dd',
    required: true,
    note: 'Expected Delivery Date (yyyy-mm-dd).',
    example: () => new Date()
  },
  {
    header: 'Purchase Date',
    key: 'purchaseDate',
    width: 14,
    numFmt: 'yyyy-mm-dd',
    required: true,
    note: 'Purchase Date (yyyy-mm-dd).',
    example: () => new Date()
  },
  {
    header: 'Customer Name',
    key: 'customerName',
    width: 22,
    text: true,
    required: true,
    note: 'Customer Name.',
    example: () => 'Corrie MacAllister'
  },
  {
    header: 'Customer Street Address',
    key: 'destStreet',
    width: 24,
    text: true,
    required: true,
    note: 'Customer Street Address.',
    example: () => 'Loon Lake'
  },
  {
    header: 'Customer State',
    key: 'destState',
    width: 16,
    text: true,
    required: true,
    note: 'Customer State (two-letter code), e.g. WA.',
    example: () => 'WA',
    validation: {
      type: 'list',
      allowBlank: false,
      formulae: [`"${US_STATE_OPTIONS.map((option) => option.value).join(',')}"`],
      showErrorMessage: true,
      errorTitle: 'Invalid state',
      error: 'Pick a US state code from the list'
    }
  },
  {
    header: 'Customer Zip Code',
    key: 'destZip',
    width: 18,
    text: true,
    required: true,
    note: 'Customer Zip Code, e.g. 99148-9625.',
    example: () => '99148-9625'
  },
  {
    header: 'Shipping Service',
    key: 'shippingService',
    width: 22,
    text: true,
    required: true,
    note: 'Shipping Service, e.g. USPS Priority Mail.',
    example: () => 'USPS Priority Mail',
    validation: {
      type: 'list',
      allowBlank: false,
      formulae: [`"${SHIPPING_SERVICES.join(',')}"`],
      showErrorMessage: true,
      errorTitle: 'Invalid shipping service',
      error: 'Pick a shipping service from the list'
    }
  },
  {
    header: 'Tracking ID',
    key: 'trackingId',
    width: 24,
    text: true,
    required: true,
    note: 'Tracking ID (stored as text so long numbers keep every digit).',
    example: () => '9201990367007536409945'
  },
  {
    header: 'Product Image',
    key: 'productImage',
    width: 34,
    text: true,
    required: true,
    note: 'Product image: file name of a PNG or JPG in the bulk images folder shown in Settings, e.g. xyz.png.',
    example: () => 'xyz.png'
  },
  {
    header: 'Product Name',
    key: 'productName',
    width: 34,
    text: true,
    required: true,
    note: 'Product name.',
    example: () => 'French Avenue Liquid Brunet Limited Edition Extrait'
  },
  {
    header: 'ASIN',
    key: 'asin',
    width: 14,
    text: true,
    required: true,
    note: 'ASIN, e.g. B0GGJHDKN2.',
    example: () => 'B0GGJHDKN2'
  },
  {
    header: 'SKU',
    key: 'sku',
    width: 16,
    text: true,
    required: true,
    note: 'SKU, e.g. VY-NQQG-83TI.',
    example: () => 'VY-NQQG-83TI'
  },
  {
    header: 'Order Item ID',
    key: 'orderItemId',
    width: 18,
    text: true,
    required: true,
    note: 'Order item ID, digits only.',
    example: () => '173396920676201'
  },
  {
    header: 'Quantity',
    key: 'quantity',
    width: 10,
    numFmt: '0',
    required: true,
    note: 'Quantity (whole number, 1 or more).',
    example: () => 1,
    validation: {
      type: 'whole',
      operator: 'greaterThanOrEqual',
      formulae: [1],
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Invalid quantity',
      error: 'Enter a whole number of 1 or more'
    }
  },
  {
    header: 'Unit Price',
    key: 'unitPrice',
    width: 12,
    numFmt: '0.00',
    required: true,
    note: 'Unit price in dollars (up to two decimals).',
    example: () => 67.99,
    validation: {
      type: 'decimal',
      operator: 'greaterThanOrEqual',
      formulae: [0],
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Invalid amount',
      error: 'Enter a non-negative amount, e.g. 67.99'
    }
  },
  {
    header: 'Tax',
    key: 'tax',
    width: 10,
    numFmt: '0.00',
    required: true,
    note: 'Tax in dollars (up to two decimals).',
    example: () => 5.44,
    validation: {
      type: 'decimal',
      operator: 'greaterThanOrEqual',
      formulae: [0],
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Invalid amount',
      error: 'Enter a non-negative amount, e.g. 5.44'
    }
  }
]

// The labels written into the sheet, in column order.
export const BULK_TEMPLATE_HEADERS = BULK_TEMPLATE_COLUMNS.map((column) => column.header)

// The app's internal field names, in column order.
export const BULK_TEMPLATE_KEYS = BULK_TEMPLATE_COLUMNS.map((column) => column.key)

// The fields an imported order must have, by internal name.
export const REQUIRED_FIELDS = BULK_TEMPLATE_COLUMNS.filter((c) => c.required).map((c) => c.key)

// Spreadsheet label -> internal field name. The importer uses it so the
// sheet can carry friendly labels while the app keeps its own names.
const HEADER_TO_KEY = new Map(
  BULK_TEMPLATE_COLUMNS.map((column) => [column.header.toLowerCase(), column.key])
)

// Internal field name -> spreadsheet label, for messages that talk about the
// sheet the user is looking at.
export const KEY_TO_HEADER = new Map(
  BULK_TEMPLATE_COLUMNS.map((column) => [column.key, column.header])
)

/**
 * The internal field name for a spreadsheet header. Unknown headers keep
 * their own name, so an extra column in the sheet is carried along instead
 * of being dropped.
 */
export function columnKeyFor(header) {
  const text = String(header ?? '').trim()
  return HEADER_TO_KEY.get(text.toLowerCase()) ?? text
}

// The item columns describe the single item of an order; the importer folds
// them into the draft's `items[0]`.
export const ITEM_FIELDS = [
  'productImage',
  'productName',
  'asin',
  'sku',
  'orderItemId',
  'quantity',
  'unitPrice'
]
