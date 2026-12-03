import { useCallback, useEffect, useRef } from 'react'
import { Button, Flex, Group, Loader, Modal, Paper, Stack, Text, ThemeIcon } from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconCloudUpload, IconDownload, IconFileTypeXls } from '@tabler/icons-react'
import OrderEditor from '../invoice/OrderEditor.jsx'
import { createEmptyDraft, createEmptyItem } from '../../../shared/order.js'
import { useBulkOrders } from './bulk/useBulkOrders.js'
import { useExport } from './bulk/useExport.js'
import { ExportProgress } from './bulk/ExportProgress.jsx'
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
  } = useBulkOrders(window.orderApi)

  const {
    status: exportStatus,
    queue,
    current,
    total: exportTotal,
    succeeded,
    failed,
    progress,
    directory,
    busy: exportBusy,
    exportOrders,
    retryFailed
  } = useExport(window.orderApi)

  const fileInputRef = useRef(null)
  const progressRef = useRef(null)

  // The progress panel is the focus once the export runs.
  useEffect(() => {
    if (exportStatus !== 'exporting') return
    progressRef.current?.scrollIntoView({ behavior: 'smooth', block: 'center' })
  }, [exportStatus])

  // Sequential on purpose: one preview is rendered, captured and written at a
  // time, and the folder is picked before the first one.
  const handleDownloadSelected = useCallback(() => {
    if (!canDownload) return
    exportOrders(selectedValidRows)
  }, [canDownload, exportOrders, selectedValidRows])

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
    async (values) => {
      if (!editingRowNumber) return
      await handleEditSave(editingRowNumber, values)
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
                        {formatFileSize(file.size)} • {processing ? 'Reading the file…' : 'Ready for validation'}
                      </Text>
                    </Stack>
                  </Group>

                  <Button
                    size="xs"
                    variant="subtle"
                    color="red"
                    disabled={processing}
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

        {/* Reading the file: the table is not ready yet. */}
        {processing && (
          <Paper withBorder radius="md" p="lg">
            <Flex justify="center" align="center" gap="sm">
              <Loader size="sm" />
              <Text size="sm" c="dimmed">
                Reading the file and preparing the table preview…
              </Text>
            </Flex>
          </Paper>
        )}

        {/* Validation */}
        {validation && !processing && <ValidationPanel validation={validation} />}

        {/* Preview */}
        {validation && !processing && validation.rows.length > 0 && (
          <Stack gap="sm" style={{ flex: 1, minHeight: 0, overflow: 'hidden' }}>
            <PreviewTable
              rows={validation.rows}
              selected={selectedRowNumbers}
              onToggleRow={handleToggleRow}
              onEditStart={handleEditStart}
            />
          </Stack>
        )}

        {/* Export progress */}
        {exportTotal > 0 && (
          <div ref={progressRef}>
            <ExportProgress
              status={exportStatus}
              queue={queue}
              current={current}
              total={exportTotal}
              succeeded={succeeded}
              failed={failed}
              progress={progress}
              directory={directory}
              onRetry={retryFailed}
            />
          </div>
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
                  disabled={!canDownload || exportStatus === 'exporting' || exportBusy}
                  loading={exportStatus === 'exporting'}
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
              saving={savingEdit}
            />
          </div>
        )}
      </Modal>
    </Paper>
  )
}
