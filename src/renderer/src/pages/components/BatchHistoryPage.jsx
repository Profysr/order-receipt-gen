import { useCallback, useEffect, useState } from 'react'
import { useDebouncedValue } from '@mantine/hooks'
import {
  ActionIcon,
  Alert,
  Badge,
  Button,
  CloseButton,
  Group,
  Modal,
  Pagination,
  Paper,
  Select,
  Stack,
  Table,
  Text,
  TextInput,
  Tooltip,
  Loader
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconAlertCircle, IconDownload, IconEye, IconRefresh, IconSearch /*, IconTrash */ } from '@tabler/icons-react'
import { orderToDraft } from '../../../../shared/order.js'
import { exportFileName, exportOrderImage } from '../../invoice/exportImage.jsx'
import { finishJob, reportJob, startJob, useActiveJob } from '../bulk/jobRegistry.js'

const ROWS_PER_PAGE_DEFAULT = 15
const PAGE_SIZE_OPTIONS = ['15', '30', '50', '100'].map((size) => ({
  value: size,
  label: `${size} / page`
}))

const batchStatusBadge = {
  pending: { label: 'Pending', color: 'blue' },
  completed: { label: 'Completed', color: 'green' },
  partially_failed: { label: 'Partially Failed', color: 'yellow' },
  failed: { label: 'Failed', color: 'red' }
}

function message(error) {
  return error instanceof Error ? error.message : String(error)
}

function BatchHistoryPage() {
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [settledKey, setSettledKey] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(ROWS_PER_PAGE_DEFAULT)
  const [working, setWorking] = useState(false)
  // id of the batch/order whose download is in flight, so only that icon swaps to a loader.
  const [downloadingBatchId, setDownloadingBatchId] = useState(null)
  const [downloadingOrderId, setDownloadingOrderId] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [debouncedSearch, , { flush }] = useDebouncedValue(search, 250)
  // A download that is running anywhere in the app: no second one may start.
  const activeJob = useActiveJob()

  // Loading is derived from the request key so the effect never sets state synchronously.
  const requestKey = `${page}|${pageSize}|${debouncedSearch}|${reloadKey}`
  const loading = settledKey !== requestKey

  useEffect(() => {
    let active = true
    const request = window.orderApi
      ? window.orderApi.listBatches({ page, pageSize, search: debouncedSearch })
      : Promise.reject(new Error('The application API is unavailable.'))

    request
      .then((result) => {
        if (!active) return
        setRows(result.rows)
        setTotal(result.total)
        setLoadError('')
        setSettledKey(requestKey)
        const lastPage = Math.max(1, Math.ceil(result.total / pageSize))
        if (page > lastPage) {
          // The last page was deleted or filtered away; the next fetch owns the loading state.
          setPage(lastPage)
        }
      })
      .catch((loadFailure) => {
        if (!active) return
        setLoadError(message(loadFailure))
        setSettledKey(requestKey)
      })

    return () => {
      active = false
    }
  }, [page, pageSize, debouncedSearch, reloadKey, requestKey])

  const refresh = useCallback(() => setReloadKey((value) => value + 1), [])

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const guard = (action) => async (...args) => {
    if (working) return
    setWorking(true)
    try {
      await action(...args)
    } catch (error) {
      notifications.show({ color: 'red', title: 'Action failed', message: message(error) })
    } finally {
      setWorking(false)
    }
  }

  const handleView = guard(async (row) => {
    const batch = await window.orderApi.getBatch(row.id)
    if (!batch) throw new Error('The batch could not be read.')
    setViewing(batch)
  })

  // Delete disabled — commented out so it can be reverted. The main process
  // still has the batch:delete handler and the preload still exposes it.
  /*  const handleDelete = guard(async (row) => {
    if (!window.confirm(`Delete batch ${row.batchNumber}?`)) return
    await window.orderApi.deleteBatch(row.id)
    refresh()
    notifications.show({
      color: 'green',
      title: 'Batch deleted',
      message: `${row.batchNumber} was removed.`
    })
  }) */

  // Writes one preview image of one order.
  const writePreview = useCallback(async (order, directory, signal = null) => {
    const draft = orderToDraft(order)
    const blob = await exportOrderImage(draft, { signal })
    const result = await window.orderApi.exportImage({
      bytes: new Uint8Array(await blob.arrayBuffer()),
      name: exportFileName(draft),
      directory
    })
    if (!result || result.canceled) throw new Error('The image was not written.')
    return result.path
  }, [])

  // Downloads the complete batch again: every preview is written again.
  const handleDownloadBatch = guard(async (row) => {
    // Only one download runs at a time, so a second one is refused instead
    // of adding load in the background.
    const job = startJob({ label: 'Downloading batch', total: 0 })
    if (!job) {
      notifications.show({
        color: 'yellow',
        title: 'A download is already running',
        message: 'Stop it from the sidebar before starting another one.'
      })
      return
    }

    setDownloadingBatchId(row.id)
    try {
      const picked = await window.orderApi.pickExportFolder()
      if (!picked || picked.canceled || !picked.directory) return

      const batch = await window.orderApi.getBatch(row.id)
      if (!batch) throw new Error('The batch could not be read.')

      reportJob(job, { total: batch.orders.length })

      let saved = 0
      for (const order of batch.orders) {
        if (job.controller.signal.aborted) break
        try {
          await writePreview(order, picked.directory, job.controller.signal)
        } catch (error) {
          // The user stopped the download: the order was not written.
          if (error?.name !== 'AbortError') throw error
          break
        }
        saved += 1
        reportJob(job, { current: saved, succeeded: saved })
      }

      if (job.controller.signal.aborted) {
        notifications.show({
          color: 'yellow',
          title: 'Download stopped',
          message: `${saved} of ${batch.orders.length} previews saved to ${picked.directory}`
        })
        return
      }

      notifications.show({
        color: 'green',
        title: 'Batch downloaded',
        message: `${saved} previews saved to ${picked.directory}`
      })
    } finally {
      finishJob(job)
      setDownloadingBatchId(null)
    }
  })

  const handleDownloadOrder = guard(async (order) => {
    setDownloadingOrderId(order.id)
    try {
      const path = await writePreview(order, '')
      notifications.show({ color: 'green', title: 'Preview saved', message: path })
    } finally {
      setDownloadingOrderId(null)
    }
  })

  if (loadError) {
    return (
      <Alert color="red" icon={<IconAlertCircle size={16} />} title="Could not load batch history">
        {loadError}
        <Button variant="light" size="xs" mt="sm" onClick={refresh}>
          Retry
        </Button>
      </Alert>
    )
  }

  return (
    <Paper withBorder p="md" radius="sm">
      <Group justify="space-between" align="center" mb="sm" wrap="nowrap">
        <Text fw={700} size="lg">
          Batch history
        </Text>
        <Button
          onClick={refresh}
          size="xs"
          variant="default"
          leftSection={<IconRefresh size={14} stroke={1.5} />}
        >
          Refresh
        </Button>
      </Group>

      <Group justify="space-between" gap="sm" mb="sm" wrap="nowrap">
        <TextInput
          placeholder="Search batch number"
          aria-label="Search batches"
          value={search}
          onChange={(event) => {
            setSearch(event.currentTarget.value)
            setPage(1)
          }}
          onKeyDown={(event) => {
            if (event.key === 'Enter') flush()
          }}
          leftSection={<IconSearch size={16} stroke={1.5} />}
          rightSection={
            search ? (
              <CloseButton
                size="xs"
                variant="transparent"
                aria-label="Clear search"
                onClick={() => {
                  setSearch('')
                  setPage(1)
                }}
              />
            ) : undefined
          }
          rightSectionPointerEvents="all"
          loading={loading}
          loadingPosition="left"
          size="xs"
          style={{ maxWidth: 280, flex: 1 }}
        />
        <Group gap="xs" wrap="nowrap">
          <Select
            size="xs"
            aria-label="Batches per page"
            data={PAGE_SIZE_OPTIONS}
            value={String(pageSize)}
            onChange={(value) => {
              setPageSize(Number(value) || ROWS_PER_PAGE_DEFAULT)
              setPage(1)
            }}
            allowDeselect={false}
            w={92}
          />
          <Text size="xs" c="dimmed" style={{ whiteSpace: 'nowrap' }}>
            {total} batch{total === 1 ? '' : 'es'}
          </Text>
        </Group>
      </Group>

      {rows.length === 0 ? (
        <Text size="sm" c="dimmed" py="lg" ta="center">
          {loading
            ? 'Loading batches…'
            : search.trim()
              ? `No batches match "${search.trim()}"`
              : 'No batches yet'}
        </Text>
      ) : (
        <>
          <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Batch #</Table.Th>
                <Table.Th>Created</Table.Th>
                <Table.Th style={{ textAlign: 'center' }}>Orders</Table.Th>
                <Table.Th style={{ textAlign: 'center' }}>Exported</Table.Th>
                <Table.Th style={{ textAlign: 'center' }}>Failed</Table.Th>
                <Table.Th>Status</Table.Th>
                <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((batch) => {
                const status = batchStatusBadge[batch.status] ?? batchStatusBadge.pending
                return (
                  <Table.Tr key={batch.id}>
                    <Table.Td>{batch.batchNumber}</Table.Td>
                    <Table.Td>{new Date(batch.createdAt).toLocaleString()}</Table.Td>
                    <Table.Td style={{ textAlign: 'center' }}>{batch.totalOrders}</Table.Td>
                    <Table.Td style={{ textAlign: 'center' }}>{batch.successfulExports}</Table.Td>
                    <Table.Td style={{ textAlign: 'center' }}>{batch.failedExports}</Table.Td>
                    <Table.Td>
                      <Badge color={status.color} variant="light" size="sm">
                        {status.label}
                      </Badge>
                    </Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <Group gap={4} justify="flex-end" wrap="nowrap">
                        <Tooltip label="View" withArrow>
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="sm"
                            aria-label={`View ${batch.batchNumber}`}
                            disabled={working}
                            onClick={() => handleView(batch)}
                          >
                            <IconEye size={16} stroke={1.5} />
                          </ActionIcon>
                        </Tooltip>
                        <Tooltip label="Download the batch again" withArrow>
                          <ActionIcon
                            variant="subtle"
                            color="green"
                            size="sm"
                            aria-label={`Download ${batch.batchNumber}`}
                            disabled={working || !batch.totalOrders || Boolean(activeJob)}
                            onClick={() => handleDownloadBatch(batch)}
                          >
                            {downloadingBatchId === batch.id ? (
                              <Loader size={14} />
                            ) : (
                              <IconDownload size={16} stroke={1.5} />
                            )}
                          </ActionIcon>
                        </Tooltip>
                        {/* Delete disabled — commented out so it can be reverted.
                          <Tooltip label="Delete" withArrow>
                            <ActionIcon
                              variant="subtle"
                              color="red"
                              size="sm"
                              aria-label={`Delete ${batch.batchNumber}`}
                              disabled={working}
                              onClick={() => handleDelete(batch)}
                            >
                              <IconTrash size={16} stroke={1.5} />
                            </ActionIcon>
                          </Tooltip>
                        */}
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                )
              })}
            </Table.Tbody>
          </Table>

          <Group justify="space-between" mt="sm" gap="sm">
            <Text size="xs" c="dimmed">
              Page {Math.min(page, totalPages)} of {totalPages}
            </Text>
            {totalPages > 1 && (
              <Pagination
                total={totalPages}
                value={Math.min(page, totalPages)}
                onChange={setPage}
                size="sm"
                siblings={1}
                boundaries={1}
                withEdges
              />
            )}
          </Group>
        </>
      )}

      <Modal
        opened={Boolean(viewing)}
        onClose={() => setViewing(null)}
        title={viewing ? `Batch ${viewing.batchNumber}` : 'Batch'}
        size="90vw"
        yOffset="2dvh"
        xOffset="5vw"
        centered
      >
        {viewing && (
          <Stack gap="sm">
            <Text size="sm" c="dimmed">
              {viewing.totalOrders} orders • {viewing.successfulExports} exported •{' '}
              {viewing.failedExports} failed •{' '}
              {new Date(viewing.createdAt).toLocaleString()}
            </Text>

            <Table highlightOnHover verticalSpacing="xs">
              <Table.Thead>
                <Table.Tr>
                  <Table.Th>Order ID</Table.Th>
                  <Table.Th>Purchase date</Table.Th>
                  <Table.Th>Tracking ID</Table.Th>
                  <Table.Th>Customer</Table.Th>
                  <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
                </Table.Tr>
              </Table.Thead>
              <Table.Tbody>
                {viewing.orders.map((order) => (
                  <Table.Tr key={order.id}>
                    <Table.Td>{order.order_id}</Table.Td>
                    <Table.Td>{order.purchase_date}</Table.Td>
                    <Table.Td>{order.tracking_id}</Table.Td>
                    <Table.Td>{order.customer_name}</Table.Td>
                    <Table.Td style={{ textAlign: 'right' }}>
                      <Group gap={4} justify="flex-end" wrap="nowrap">
                        <Tooltip label={`Download ${order.order_id}`} withArrow>
                          <ActionIcon
                            variant="subtle"
                            color="gray"
                            size="sm"
                            aria-label={`Download ${order.order_id}`}
                            disabled={working}
                            onClick={() => handleDownloadOrder(order)}
                          >
                            {downloadingOrderId === order.id ? (
                              <Loader size={14} />
                            ) : (
                              <IconDownload size={16} stroke={1.5} />
                            )}
                          </ActionIcon>
                        </Tooltip>
                      </Group>
                    </Table.Td>
                  </Table.Tr>
                ))}
              </Table.Tbody>
            </Table>
          </Stack>
        )}
      </Modal>
    </Paper>
  )
}

export default BatchHistoryPage
