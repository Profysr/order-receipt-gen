// Column spec for the bulk order import file.
//
// Single source of truth for: the generated .xlsx template, the .csv template,
// the importer's column checks, and the bulk preview table. The app and the
// spreadsheet can therefore never drift apart.
//
// Column names match the order form field names. Every field of the order
// form is required, so every column is required too. The item columns
// describe the single item of an order.
import { TRACKING_MAX_LENGTH } from './order.js'

// How many rows one import keeps. The template only guards this many rows
// with Excel's own validation, so the sheet and the importer agree.
export const MAX_ROWS_PER_BATCH = 500

export const BULK_TEMPLATE_COLUMNS = [
  {
    header: 'orderId',
    width: 22,
    text: true,
    required: true,
    note: 'Order ID, e.g. 111-123456-12345678.',
    example: () => '111-123456-12345678'
  },
  {
    header: 'senderName',
    width: 24,
    text: true,
    required: true,
    note: 'Sender name.',
    example: () => 'EPIC TRADINGS LLC'
  },
  {
    header: 'senderZip',
    width: 14,
    text: true,
    required: true,
    note: 'Sender zip code, e.g. 30253-5029.',
    example: () => '30253-5029'
  },
  {
    header: 'shippingDate',
    width: 14,
    numFmt: 'yyyy-mm-dd',
    required: true,
    note: 'Shipping date (yyyy-mm-dd).',
    example: () => new Date()
  },
  {
    header: 'expectedDelivery',
    width: 16,
    numFmt: 'yyyy-mm-dd',
    required: true,
    note: 'Expected delivery date (yyyy-mm-dd).',
    example: () => new Date()
  },
  {
    header: 'purchaseDate',
    width: 14,
    numFmt: 'yyyy-mm-dd',
    required: true,
    note: 'Purchase date (yyyy-mm-dd).',
    example: () => new Date()
  },
  {
    header: 'customerName',
    width: 22,
    text: true,
    required: true,
    note: 'Customer name.',
    example: () => 'Corrie MacAllister'
  },
  {
    header: 'destStreet',
    width: 24,
    text: true,
    required: true,
    note: 'Destination street.',
    example: () => 'Loon Lake'
  },
  {
    header: 'destState',
    width: 10,
    text: true,
    required: true,
    note: 'Destination state (two-letter code), e.g. WA.',
    example: () => 'WA'
  },
  {
    header: 'destZip',
    width: 14,
    text: true,
    required: true,
    note: 'Destination zip code, e.g. 99148-9625.',
    example: () => '99148-9625'
  },
  {
    header: 'shippingService',
    width: 22,
    text: true,
    required: true,
    note: 'Shipping service, e.g. USPS Priority Mail.',
    example: () => 'USPS Priority Mail'
  },
  {
    header: 'trackingId',
    width: 24,
    text: true,
    required: true,
    note: `Tracking ID, up to ${TRACKING_MAX_LENGTH} characters. The cell is formatted as text so long numbers keep every digit.`,
    example: () => '9201990367007536409945'
  },
  {
    header: 'productImage',
    width: 34,
    text: true,
    required: true,
    note: 'Product image: full path of a PNG or JPG file on this computer, e.g. C:\\Catalog\\mug.jpg.',
    example: () => 'C:\\Catalog\\product.jpg'
  },
  {
    header: 'productName',
    width: 34,
    text: true,
    required: true,
    note: 'Product name.',
    example: () => 'French Avenue Liquid Brunet Limited Edition Extrait'
  },
  {
    header: 'asin',
    width: 14,
    text: true,
    required: true,
    note: 'ASIN, e.g. B0GGJHDKN2.',
    example: () => 'B0GGJHDKN2'
  },
  {
    header: 'sku',
    width: 16,
    text: true,
    required: true,
    note: 'SKU, e.g. VY-NQQG-83TI.',
    example: () => 'VY-NQQG-83TI'
  },
  {
    header: 'orderItemId',
    width: 18,
    text: true,
    required: true,
    note: 'Order item ID, digits only.',
    example: () => '173396920676201'
  },
  {
    header: 'quantity',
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
    header: 'unitPrice',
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
    header: 'tax',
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

export const BULK_TEMPLATE_HEADERS = BULK_TEMPLATE_COLUMNS.map((column) => column.header)

export const REQUIRED_FIELDS = BULK_TEMPLATE_COLUMNS.filter((c) => c.required).map((c) => c.header)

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
