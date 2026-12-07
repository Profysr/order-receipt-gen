import { useCallback, useState } from 'react'
import { notifications } from '@mantine/notifications'
import { validateOrderImport, REQUIRED_FIELDS } from './validation.js'
import { importProductImages } from './productImages.js'
import { draftToPayload } from '../../../../shared/order.js'

// .xlsx / .xlsm are read by the main process. No other format is accepted.
function isSpreadsheet(fileName) {
  return /\.xls[xm]?$/i.test(String(fileName ?? ''))
}

// Every imported row gets its own id, so the row always maps to the same
// order in the database: saving it again updates it instead of duplicating.
function createId() {
  return globalThis.crypto?.randomUUID?.() ?? `row-${Date.now()}-${Math.random().toString(36).slice(2)}`
}

// State for the bulk import screen:
//   file/validation: file selection, parsing, validation, per-row selection
//   edit: the row currently being edited in the form modal
//   preview: the rows handed to the preview modal when downloading
export function useBulkOrders(api) {
  const [file, setFile] = useState(null)
  const [fileName, setFileName] = useState('')
  const [parsed, setParsed] = useState({ headers: [], rows: [] })
  const [validation, setValidation] = useState(null) // null | { valid, errors, rows: [...] }
  const [selectedRowNumbers, setSelectedRowNumbers] = useState(new Set())
  const [editingRowNumber, setEditingRowNumber] = useState(null)
  const [savingEdit, setSavingEdit] = useState(false)
  // True while the file is read, the rows are checked and the images are
  // copied in: the table is not ready yet.
  const [processing, setProcessing] = useState(false)

  const validRows = validation ? validation.rows.filter((r) => r.isValid) : []
  const selectedValidRows = validRows.filter((r) => selectedRowNumbers.has(r.rowNumber))
  const canDownload = selectedValidRows.length > 0

  const downloadBlob = useCallback((blob, name) => {
    const url = URL.createObjectURL(blob)
    const a = document.createElement('a')
    a.href = url
    a.download = name
    document.body.appendChild(a)
    a.click()
    document.body.removeChild(a)
    URL.revokeObjectURL(url)
  }, [])

  const handleTemplateDownload = useCallback(async () => {
    const buffer = await api.getSpreadsheetTemplate()
    downloadBlob(
      new Blob([buffer], {
        type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet'
      }),
      'order-import-template.xlsx'
    )
  }, [api, downloadBlob])

  const processFile = useCallback(
    async (selected) => {
      setProcessing(true)
      try {
        let parsedResult
        try {
          if (!isSpreadsheet(selected.name)) {
            throw new Error('Only Excel files (.xlsx, .xlsm) can be imported.')
          }
          const buffer = await selected.arrayBuffer()
          parsedResult = await api.parseSpreadsheet(buffer)
        } catch (error) {
          setParsed({ headers: [], rows: [] })
          setValidation({
            valid: false,
            errors: [error instanceof Error ? error.message : String(error)],
            warnings: [],
            rows: [],
            truncated: false
          })
          setSelectedRowNumbers(new Set())
          return
        }

        setParsed(parsedResult)

        const validationResult = validateOrderImport(parsedResult)
        // Every row keeps its own id so it maps to one order in the database.
        validationResult.rows = validationResult.rows.map((row) => ({ ...row, dbId: createId() }))
        // The product image column names a file in the bulk-images folder;
        // copy it into the app's image folder before the rows are used.
        await importProductImages(validationResult.rows, api)
        validationResult.valid = validationResult.rows.every((row) => row.isValid)
        setValidation(validationResult)

        if (validationResult.valid) {
          setSelectedRowNumbers(new Set(validationResult.rows.map((r) => r.rowNumber)))
        } else {
          setSelectedRowNumbers(new Set())
        }
      } catch (error) {
        // The inner block above reports the usual import errors in the
        // validation panel; this one is for anything unexpected.
        notifications.show({
          color: 'red',
          title: 'Import failed',
          message: error instanceof Error ? error.message : String(error)
        })
      } finally {
        setProcessing(false)
      }
    },
    [api]
  )

  const handleFileChange = useCallback(
    (event) => {
      const selected = event.target.files?.[0]
      if (!selected) return
      setFile(selected)
      setFileName(selected.name)
      setParsed({ headers: [], rows: [] })
      setValidation(null)
      setSelectedRowNumbers(new Set())
      processFile(selected)
    },
    [processFile]
  )

  const handleDrop = useCallback(
    (event) => {
      event.preventDefault()
      const selected = event.dataTransfer.files?.[0]
      if (!selected) return
      setFile(selected)
      setFileName(selected.name)
      // The old rows are dropped: the table belongs to the new file once it
      // has been read.
      setParsed({ headers: [], rows: [] })
      setValidation(null)
      setSelectedRowNumbers(new Set())
      processFile(selected)
    },
    [processFile]
  )

  const handleRemoveFile = useCallback(() => {
    setFile(null)
    setFileName('')
    setParsed({ headers: [], rows: [] })
    setValidation(null)
    setSelectedRowNumbers(new Set())
  }, [])

  const handleToggleRow = useCallback((rowNumber) => {
    setSelectedRowNumbers((prev) => {
      const next = new Set(prev)
      if (next.has(rowNumber)) next.delete(rowNumber)
      else next.add(rowNumber)
      return next
    })
  }, [])

  const handleToggleAll = useCallback(() => {
    const allValid = new Set(validRows.map((r) => r.rowNumber))
    const currentlyAll = validRows.every((r) => selectedRowNumbers.has(r.rowNumber))
    setSelectedRowNumbers(currentlyAll ? new Set() : allValid)
  }, [validRows, selectedRowNumbers])

  const handleEditStart = useCallback(
    (rowNumber) => {
      const entry = validation?.rows.find((r) => r.rowNumber === rowNumber)?.entry
      if (!entry) return
      setEditingRowNumber(rowNumber)
    },
    [validation]
  )

  const handleEditSave = useCallback(
    async (rowNumber, values) => {
      const row = validation?.rows.find((r) => r.rowNumber === rowNumber)
      if (!row) return

      const updatedEntry = { ...row.entry, ...values }

      // Re-validate through the importer so an edited row is held to exactly
      // the same rules as an imported one.
      const result = validateOrderImport({
        headers: validation.headers ?? REQUIRED_FIELDS,
        rows: [updatedEntry]
      })
      const checked = result.rows[0]
      const errors = checked?.errors ?? []
      const entry = checked?.entry ?? updatedEntry

      // A valid edit is stored right away, so it survives a refresh and can
      // be downloaded again from the history.
      if (errors.length === 0) {
        setSavingEdit(true)
        try {
          await api.saveOrder(draftToPayload(entry, row.dbId))
        } catch (error) {
          notifications.show({
            color: 'red',
            title: 'Order not saved',
            message: error instanceof Error ? error.message : String(error)
          })
          return
        } finally {
          setSavingEdit(false)
        }
      }

      setValidation((prev) => {
        if (!prev) return prev
        const rows = prev.rows.map((r) =>
          r.rowNumber === rowNumber
            ? { ...r, entry, errors, isValid: errors.length === 0 }
            : r
        )
        return { ...prev, rows }
      })
      setEditingRowNumber(null)
    },
    [api, validation]
  )

  const handleEditCancel = useCallback(() => {
    setEditingRowNumber(null)
  }, [])

  return {
    file,
    fileName,
    parsed,
    validation,
    validRows,
    invalidRows: validation ? validation.rows.filter((r) => !r.isValid) : [],
    selectedRowNumbers,
    selectedValidRows,
    canDownload,
    editingRowNumber,
    savingEdit,
    processing,
    handleTemplateDownload,
    handleFileChange,
    handleDrop,
    handleRemoveFile,
    handleToggleRow,
    handleToggleAll,
    handleEditStart,
    handleEditSave,
    handleEditCancel
  }
}
