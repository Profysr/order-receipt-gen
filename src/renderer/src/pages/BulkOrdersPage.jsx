import { useCallback, useRef, useState } from 'react'
import { Button, Group, Modal, Paper, Stack, Text, ThemeIcon } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconCloudUpload, IconDownload, IconFileTypeXls } from '@tabler/icons-react'
import OrderEditor from '../invoice/OrderEditor.jsx'
import OrderPreview from '../invoice/OrderPreview.jsx'
import { exportFileName, exportOrderImage } from '../invoice/exportImage.jsx'
import { createEmptyDraft, createEmptyItem } from '../../../shared/order.js'
import { useBulkOrders } from './bulk/useBulkOrders.js'
import { PreviewTable } from './bulk/PreviewTable.jsx'
import { ValidationPanel } from './bulk/ValidationPanel.jsx'

function formatFileSize(bytes) {
  if (!bytes) return ''
  if (bytes < 1024 * 1024) return `${Math.max(1, Math.round(bytes / 1024))} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function today() {
  const date = new Date()
  const pad = (part) => String(part).padStart(2, '0')
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`
}

export default function BulkOrdersPage() {
  const {
    file,
    fileName,
    validation,
    validRows,
    selectedRowNumbers,
    selectedValidRows,
    canDownload,
    editingRowNumber,
    previewOrders,
    handleTemplateDownload,
    handleFileChange,
    handleDrop,
    handleRemoveFile,
    handleToggleRow,
    handleToggleAll,
    handleEditStart,
    handleEditSave,
    handleEditCancel,
    handleDownloadSelected,
    handlePreviewClose
  } = useBulkOrders(window.orderApi)

  const fileInputRef = useRef(null)
  const [exporting, setExporting] = useState(false)

  // Sequential on purpose: one preview is rendered, captured and written at a
  // time, and the first save picks the folder that the rest reuse.
  const handleExportImages = useCallback(async () => {
    if (!previewOrders?.length || exporting) return
    setExporting(true)
    try {
      let directory
      let saved = 0
      for (const order of previewOrders) {
        const blob = await exportOrderImage(order)
        const result = await window.orderApi.exportImage({
          bytes: new Uint8Array(await blob.arrayBuffer()),
          name: exportFileName(order),
          directory
        })
        if (result.canceled) break
        directory = result.directory
        saved += 1
      }
      if (saved > 0) {
        notifications.show({
          color: 'green',
          title: 'Images exported',
          message: `Saved ${saved} of ${previewOrders.length} to ${directory}`
        })
        handlePreviewClose()
      }
    } catch (error) {
      notifications.show({
        color: 'red',
        title: 'Export failed',
        message: error instanceof Error ? error.message : String(error)
      })
    } finally {
      setExporting(false)
    }
  }, [previewOrders, exporting, handlePreviewClose])

  const handleRemoveFileWithReset = useCallback(() => {
    handleRemoveFile()
    // Reset the native file input so re-picking the same file fires onChange again.
    if (fileInputRef.current) fileInputRef.current.value = ''
  }, [handleRemoveFile])

  const handleTemplateDownloadWithFeedback = useCallback(async () => {
    try {
      await handleTemplateDownload()
    } catch (error) {
      notifications.show({
        color: 'red',
        title: 'Template download failed',
        message: error instanceof Error ? error.message : String(error)
      })
    }
  }, [handleTemplateDownload])

  // The entry currently being edited in the form modal.
  const editingEntry = validation?.rows.find((r) => r.rowNumber === editingRowNumber)?.entry ?? null
  const editInitialValues = editingEntry
    ? {
        ...createEmptyDraft({ date: today() }),
        ...editingEntry,
        // The form edits a single item; imported rows carry the item inline.
        items: editingEntry.items?.length ? editingEntry.items : [createEmptyItem()]
      }
    : null

  const handleEditModalSave = useCallback(
    (values) => {
      if (!editingRowNumber) return
      handleEditSave(editingRowNumber, values)
    },
    [editingRowNumber, handleEditSave]
  )

  return (
    <Paper
      withBorder
      p="md"
      radius="sm"
      className="app-page"
      style={{ display: 'flex', flexDirection: 'column', minHeight: 0 }}
    >
      <Stack gap="md" style={{ minHeight: 0 }}>
        {/* Header */}
        <Group justify="space-between" align="center">
          <Stack gap={2}>
            <Text fw={700} size="lg">
              Bulk orders
            </Text>
            <Text size="sm" c="dimmed">
              Import an Excel file, review the rows, and download the order previews.
            </Text>
          </Stack>

          <Button
            variant="light"
            color="gray"
            size="sm"
            leftSection={<IconCloudUpload size={16} />}
            onClick={handleTemplateDownloadWithFeedback}
          >
            Download Template
          </Button>
        </Group>

        {/* Upload card */}
        <Paper
          withBorder
          radius="md"
          p="lg"
          style={{
            borderStyle: 'dashed',
            borderWidth: 1,
            borderColor: 'var(--app-border-strong)',
            background: 'var(--app-surface)'
          }}
          onDrop={handleDrop}
          onDragOver={(e) => e.preventDefault()}
        >
          <Stack align="center" gap="sm">
            <ThemeIcon size={48} radius="xl" variant="light" color="pine">
              <IconCloudUpload size={25} />
            </ThemeIcon>

            <Stack align="center" gap={4}>
              <Text fw={600} size="sm">
                {file ? 'File selected' : 'Upload your file'}
              </Text>
              <Text size="xs" c="dimmed" ta="center">
                Drag and drop your file here, or browse from your computer.
              </Text>
            </Stack>

            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xlsm"
              onChange={handleFileChange}
              hidden
            />

            {!file ? (
              <Button
                size="sm"
                variant="default"
                onClick={() => fileInputRef.current?.click()}
              >
                Browse Files
              </Button>
            ) : (
              <Paper withBorder radius="md" p="sm" w="100%" maw={420}>
                <Group justify="space-between" wrap="nowrap">
                  <Group gap="sm" wrap="nowrap" style={{ minWidth: 0 }}>
                    <ThemeIcon variant="light" color="green" size="lg">
                      <IconFileTypeXls size={20} />
                    </ThemeIcon>
                    <Stack gap={2} style={{ minWidth: 0 }}>
                      <Text size="sm" fw={600} truncate>
                        {fileName}
                      </Text>
                      <Text size="xs" c="dimmed">
                        {formatFileSize(file.size)} • Ready for validation
                      </Text>
                    </Stack>
                  </Group>

                  <Button
                    size="xs"
                    variant="subtle"
                    color="red"
                    onClick={handleRemoveFileWithReset}
                  >
                    Remove
                  </Button>
                </Group>
              </Paper>
            )}

            <Text size="xs" c="dimmed">
              Supported format: Excel (.xlsx, .xlsm)
            </Text>
          </Stack>
        </Paper>

        {/* Validation */}
        {validation && <ValidationPanel validation={validation} />}

        {/* Preview */}
        {validation && validation.rows.length > 0 && (
          <Stack gap="sm" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <PreviewTable
              rows={validation.rows}
              selected={selectedRowNumbers}
              onToggleRow={handleToggleRow}
              onEditStart={handleEditStart}
            />
          </Stack>
        )}

        {/* Download actions */}
        {validRows.length > 0 && (
          <Paper withBorder radius="md" p="sm">
            <Group justify="space-between" align="center">
              <Button
                size="xs"
                variant="subtle"
                color="gray"
                onClick={handleToggleAll}
              >
                {selectedValidRows.length === validRows.length ? 'Unselect all' : 'Select all valid'}
              </Button>

              <Group gap="sm">
                <Text size="xs" c="dimmed">
                  {selectedValidRows.length} of {validRows.length} selected
                </Text>

                <Button
                  size="sm"
                  leftSection={<IconDownload size={16} />}
                  onClick={handleDownloadSelected}
                  disabled={!canDownload}
                >
                  Download Selected
                </Button>
              </Group>
            </Group>
          </Paper>
        )}
      </Stack>

      {/* Edit order modal: opens the order form for the selected row. */}
      <Modal
        opened={Boolean(editingRowNumber && editingEntry)}
        onClose={handleEditCancel}
        title={`Edit Row ${editingRowNumber}`}
        size="90vw"
        centered
      >
        {editInitialValues && (
          <div className="bulk-edit-form">
            <OrderEditor
              key={editingRowNumber}
              initialValues={editInitialValues}
              onAction={handleEditModalSave}
              action="save"
            />
          </div>
        )}
      </Modal>

      {/* Preview modal: shows the orders picked for download. */}
      <Modal
        opened={Boolean(previewOrders)}
        onClose={handlePreviewClose}
        title="Order preview"
        size="90vw"
        yOffset="2dvh"
        xOffset="5vw"
        padding={0}
      >
        <Stack gap="md">
          {previewOrders?.map((order, index) => (
            <OrderPreview key={index} order={order} />
          ))}
          <Group
            justify="flex-end"
            p="md"
            style={{ borderTop: '1px solid var(--app-border)' }}
          >
            <Button
              size="sm"
              loading={exporting}
              leftSection={<IconDownload size={16} />}
              onClick={handleExportImages}
            >
              Save {previewOrders?.length ?? 0}{' '}
              {(previewOrders?.length ?? 0) === 1 ? 'image' : 'images'}
            </Button>
          </Group>
        </Stack>
      </Modal>
    </Paper>
  )
}
