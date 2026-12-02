// Column spec for the bulk order import file.
//
// Single source of truth for: the generated .xlsx template, the .csv template,
// the importer's column checks, and the bulk preview table. The app and the
// spreadsheet can therefore never drift apart.
//
// Column names match the order form field names, so a row maps 1:1 onto the
// database columns. The order number is NOT required: the app generates one
// (ORD-0001) for rows that do not carry their own.
export const BULK_TEMPLATE_COLUMNS = [
  {
    header: 'orderNumber',
    width: 22,
    text: true,
    required: false,
    note: 'Order number (optional). Leave empty and the app generates one.',
    example: () => '113-6013387-7461851'
  },
  {
    header: 'orderDate',
    width: 14,
    numFmt: 'yyyy-mm-dd',
    required: true,
    note: 'Order date (yyyy-mm-dd). Leave empty to use today.',
    example: () => new Date()
  },
  {
    header: 'trackingNumber',
    width: 24,
    text: true,
    required: true,
    note: 'Tracking number. Digits only — the cell is formatted as text so long numbers keep every digit.',
    example: () => '9201990367007536409945'
  },
  {
    header: 'buyerName',
    width: 20,
    required: true,
    note: 'Buyer name.',
    example: () => 'Danielle'
  },
  {
    header: 'shippingAddress',
    width: 36,
    required: true,
    note: 'Shipping address.',
    example: () => '123 Main St, Anytown, ST 12345'
  },
  {
    header: 'paymentMethod',
    width: 18,
    required: false,
    note: 'Payment method (optional), e.g. Credit card.',
    example: () => 'Credit card'
  },
  {
    header: 'itemsTotal',
    width: 12,
    numFmt: '0.00',
    required: true,
    note: 'Items total in dollars (up to two decimals).',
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
    example: () => 5.61,
    validation: {
      type: 'decimal',
      operator: 'greaterThanOrEqual',
      formulae: [0],
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Invalid amount',
      error: 'Enter a non-negative amount, e.g. 5.61'
    }
  },
  {
    header: 'grandTotal',
    width: 12,
    numFmt: '0.00',
    required: true,
    note: 'Grand total in dollars (up to two decimals).',
    example: () => 73.6,
    validation: {
      type: 'decimal',
      operator: 'greaterThanOrEqual',
      formulae: [0],
      allowBlank: false,
      showErrorMessage: true,
      errorTitle: 'Invalid amount',
      error: 'Enter a non-negative amount, e.g. 73.60'
    }
  }
]

export const BULK_TEMPLATE_HEADERS = BULK_TEMPLATE_COLUMNS.map((column) => column.header)

export const REQUIRED_FIELDS = BULK_TEMPLATE_COLUMNS.filter((c) => c.required).map((c) => c.header)
