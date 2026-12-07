// Spreadsheet support for bulk order import: builds the .xlsx template and reads
// .xlsx imports. Runs in the main process (ExcelJS is a Node library) and is
// exposed to the renderer over IPC.
import ExcelJS from 'exceljs'
import {
  BULK_TEMPLATE_COLUMNS,
  MAX_ROWS_PER_BATCH,
  columnKeyFor
} from '../shared/bulk-template.js'

// The importer keeps this many rows; the sheet guards exactly the same rows.
const VALIDATION_ROWS = MAX_ROWS_PER_BATCH
const ACCENT = 'FF2563EB'
const HEADER_FILL = 'FFEFF6FF'

function columnLetter(index) {
  let letter = ''
  let value = index
  while (value > 0) {
    const remainder = (value - 1) % 26
    letter = String.fromCharCode(65 + remainder) + letter
    value = Math.floor((value - 1) / 26)
  }
  return letter
}

function formatExample(column) {
  const value = column.example()
  if (!(value instanceof Date)) return String(value)
  const pad = (part) => String(part).padStart(2, '0')
  return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
}

function buildOrdersSheet(workbook) {
  const sheet = workbook.addWorksheet('Orders', {
    views: [{ state: 'frozen', ySplit: 1 }]
  })

  // The format belongs to the column, not to a single cell: the rows the user
  // types keep it. A tracking ID typed into a General cell becomes a float
  // and loses its digits.
  BULK_TEMPLATE_COLUMNS.forEach((column, index) => {
    const sheetColumn = sheet.getColumn(index + 1)
    sheetColumn.width = column.width
    if (column.text) sheetColumn.numFmt = '@'
    if (column.numFmt) sheetColumn.numFmt = column.numFmt
  })

  const header = sheet.getRow(1)
  header.height = 22
  BULK_TEMPLATE_COLUMNS.forEach((column, index) => {
    const cell = header.getCell(index + 1)
    cell.value = column.header
    cell.font = { bold: true, color: { argb: 'FF1F2937' } }
    cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
    cell.alignment = { vertical: 'middle', horizontal: 'left' }
    cell.border = { bottom: { style: 'thin', color: { argb: ACCENT } } }
    cell.note = `${column.required ? 'Required' : 'Optional'} — ${column.note}`
  })
  sheet.autoFilter = {
    from: { row: 1, column: 1 },
    to: { row: 1, column: BULK_TEMPLATE_COLUMNS.length }
  }

  // Dropdowns and numeric guards for every row the user is likely to type in.
  // The range is written straight into the validation model: ExcelJS's own
  // optimiser sorts addresses as strings, so per-cell validations produce
  // overlapping sqrefs (D2:D200 + D10:D200) that Excel may report as corrupt.
  BULK_TEMPLATE_COLUMNS.forEach((column, index) => {
    if (!column.validation) return
    const letter = columnLetter(index + 1)
    const lastRow = VALIDATION_ROWS + 1
    sheet.dataValidations.model[`${letter}2:${letter}${lastRow}`] = { ...column.validation }
  })

  return sheet
}

function buildInstructionsSheet(workbook) {
  const sheet = workbook.addWorksheet('Instructions')
  sheet.getColumn(1).width = 22
  sheet.getColumn(2).width = 12
  sheet.getColumn(3).width = 44
  sheet.getColumn(4).width = 26

  const title = sheet.getRow(1)
  title.getCell(1).value = 'Bulk order spreadsheet — how to fill it in'
  title.getCell(1).font = { bold: true, size: 14 }

  const guide = [
    [],
    ['Column', 'Required', 'Format', 'Example'],
    ...BULK_TEMPLATE_COLUMNS.map((column) => [
      column.header,
      column.required ? 'Yes' : 'No',
      column.note,
      formatExample(column)
    ]),
    [],
    ['Where to type', 'Yes', 'Enter your orders in row 2 and down. Row 1 is the header and stays as it is.', ''],
    ['Order ID', 'Yes', 'The Amazon order ID, e.g. 111-123456-12345678.', ''],
    ['Dates', 'Yes', 'Written as yyyy-mm-dd.', ''],
    [
      'Tracking / ZIP',
      'Yes',
      'Cells are pre-formatted as text so leading zeros and long numbers survive.',
      ''
    ],
    [
      'Product image',
      'Yes',
      'File name of a PNG or JPG in the bulk images folder shown in Settings, e.g. xyz.png. The file name must match exactly.',
      ''
    ],
    ['Row limit', 'Yes', `Only the first ${MAX_ROWS_PER_BATCH} rows are imported; the rest are ignored.`, '']
  ]

  guide.forEach((values, rowIndex) => {
    values.forEach((value, colIndex) => {
      const cell = sheet.getRow(rowIndex + 1).getCell(colIndex + 1)
      if (value === '') return
      cell.value = value
      if (rowIndex === 1) {
        cell.font = { bold: true }
        cell.fill = { type: 'pattern', pattern: 'solid', fgColor: { argb: HEADER_FILL } }
      }
    })
  })

  return sheet
}

export function buildTemplateWorkbook() {
  const workbook = new ExcelJS.Workbook()
  workbook.creator = 'Amazon Order Preview'
  buildOrdersSheet(workbook)
  buildInstructionsSheet(workbook)
  return workbook
}

export async function buildTemplateBuffer() {
  return await buildTemplateWorkbook().xlsx.writeBuffer()
}

function pad(part) {
  return String(part).padStart(2, '0')
}

// ExcelJS does not apply the cell's number format to `cell.text` for date
// cells, so date cells are formatted here from their Date value.
function cellValue(cell) {
  const value = cell.value
  if (value instanceof Date) {
    return `${value.getFullYear()}-${pad(value.getMonth() + 1)}-${pad(value.getDate())}`
  }
  if (value && typeof value === 'object' && value.result !== undefined) {
    return String(value.result)
  }
  if (value === null || value === undefined) return ''
  return String(value)
}

/**
 * Read the first sheet of a workbook into { headers, rows }.
 * Values are strings; date cells are formatted as yyyy-mm-dd so they can be
 * validated and stored as-is.
 *
 * The sheet carries friendly labels ("Tracking ID"); the app works with its
 * own field names ("trackingId"), so the headers are translated here and
 * every row uses the internal names.
 */
export async function parseSpreadsheet(buffer) {
  const workbook = new ExcelJS.Workbook()
  await workbook.xlsx.load(buffer)
  const sheet = workbook.worksheets[0]
  if (!sheet) return { headers: [], rows: [] }

  const headerRow = sheet.getRow(1)
  const labels = []
  headerRow.eachCell({ includeEmpty: true }, (cell, colNumber) => {
    labels[colNumber - 1] = String(cell.text ?? '').trim()
  })
  while (labels.length && !labels[labels.length - 1]) labels.pop()
  if (!labels.length) return { headers: [], rows: [] }

  const headers = labels.map(columnKeyFor)

  const rows = []
  for (let rowNumber = 2; rowNumber <= sheet.rowCount; rowNumber++) {
    const row = sheet.getRow(rowNumber)
    const values = labels.map((_label, index) => cellValue(row.getCell(index + 1)))
    if (values.every((value) => value === '')) continue
    const entry = {}
    headers.forEach((header, index) => {
      entry[header] = values[index]
    })
    rows.push(entry)
  }

  return { headers, rows }
}
