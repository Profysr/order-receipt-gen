import { useEffect, useState } from 'react'
import { useDebouncedValue } from '@mantine/hooks'
import {
  ActionIcon,
  Alert,
  Button,
  CloseButton,
  Group,
  Modal,
  Pagination,
  Paper,
  Select,
  Table,
  Text,
  TextInput,
  Tooltip,
  Loader
} from '@mantine/core'
import { notifications } from '@mantine/notifications'
import { IconAlertCircle, IconDownload, IconEye, IconPencil, IconRefresh, IconSearch /*, IconTrash */ } from '@tabler/icons-react'
import { formatMoney, orderToDraft } from '../../../../shared/order.js'
import { exportFileName, exportOrderImage } from '../../invoice/exportImage.jsx'
import OrderPreview from '../../invoice/OrderPreview.jsx'
import './SavedOrdersPage.css'

const ROWS_PER_PAGE_DEFAULT = 15
const PAGE_SIZE_OPTIONS = ['15', '30', '50', '100'].map((size) => ({
  value: size,
  label: `${size} / page`
}))

function message(error) {
  return error instanceof Error ? error.message : String(error)
}

function SavedOrdersPage({ onEdit }) {
  const [rows, setRows] = useState([])
  const [total, setTotal] = useState(0)
  const [settledKey, setSettledKey] = useState(null)
  const [loadError, setLoadError] = useState('')
  const [reloadKey, setReloadKey] = useState(0)
  const [search, setSearch] = useState('')
  const [page, setPage] = useState(1)
  const [pageSize, setPageSize] = useState(ROWS_PER_PAGE_DEFAULT)
  const [working, setWorking] = useState(false)
  // id of the order whose download is in flight, so only that row's icon swaps to a loader.
  const [downloadingId, setDownloadingId] = useState(null)
  const [viewing, setViewing] = useState(null)
  const [debouncedSearch, , { flush }] = useDebouncedValue(search, 250)

  // Loading is derived from the request key so the effect never sets state synchronously.
  const requestKey = `${page}|${pageSize}|${debouncedSearch}|${reloadKey}`
  const loading = settledKey !== requestKey

  useEffect(() => {
    let active = true
    const request = window.orderApi
      ? window.orderApi.listOrders({ page, pageSize, search: debouncedSearch })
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

  const refresh = () => setReloadKey((value) => value + 1)

  const totalPages = Math.max(1, Math.ceil(total / pageSize))

  const guard = (action) => async (row) => {
    if (working) return
    setWorking(true)
    try {
      await action(row)
    } catch (error) {
      notifications.show({ color: 'red', title: 'Action failed', message: message(error) })
    } finally {
      setWorking(false)
    }
  }

  const handleView = guard(async (row) => {
    setViewing(row)
  })

  const handleEdit = guard(async (row) => {
    onEdit(row)
  })

  const handleDownload = guard(async (row) => {
    setDownloadingId(row.id)
    try {
      const draft = orderToDraft(row)
      const blob = await exportOrderImage(draft)
      const result = await window.orderApi.exportImage({
        bytes: new Uint8Array(await blob.arrayBuffer()),
        name: exportFileName(draft)
      })
      if (result.canceled) return
      notifications.show({
        color: 'green',
        title: 'Image saved',
        message: result.path
      })
    } finally {
      setDownloadingId(null)
    }
  })

  // Delete disabled — commented out so it can be reverted.
  /*  const handleDelete = guard(async (row) => {
    if (!window.confirm(`Delete order ${row.order_id}?`)) return
    await window.orderApi.deleteOrder(row.id)
    refresh()
    notifications.show({
      color: 'green',
      title: 'Order deleted',
      message: `${row.order_id} was removed.`
    })
  } */

  if (loadError) {
    return (
      <Alert color="red" icon={<IconAlertCircle size={16} />} title="Could not load saved orders">
        {loadError}
        <Button variant="light" size="xs" mt="sm" onClick={refresh}>
          Retry
        </Button>
      </Alert>
    )
  }

  return (
    <Paper withBorder p="md" radius="sm" className="saved-orders-panel">
      <Group justify="space-between" align="center" mb="sm" wrap="nowrap">
        <Text fw={700} size="lg">
          Order history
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
          placeholder="Search order, tracking or buyer"
          aria-label="Search orders"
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
          className="saved-orders-search"
        />
        <Group gap="xs" wrap="nowrap">
          <Select
            size="xs"
            aria-label="Orders per page"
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
            {total} order{total === 1 ? '' : 's'}
          </Text>
        </Group>
      </Group>

      {rows.length === 0 ? (
        <Text size="sm" c="dimmed" py="lg" ta="center">
          {loading
            ? 'Loading orders…'
            : search.trim()
              ? `No orders match "${search.trim()}"`
              : 'No orders yet'}
        </Text>
      ) : (
        <>
          <Table highlightOnHover verticalSpacing="xs" horizontalSpacing="sm">
            <Table.Thead>
              <Table.Tr>
                <Table.Th>Order ID</Table.Th>
                <Table.Th>Purchase date</Table.Th>
                <Table.Th>Tracking ID</Table.Th>
                <Table.Th>Customer</Table.Th>
                <Table.Th>Destination</Table.Th>
                <Table.Th style={{ textAlign: 'right' }}>Refund</Table.Th>
                <Table.Th style={{ textAlign: 'right' }}>Actions</Table.Th>
              </Table.Tr>
            </Table.Thead>
            <Table.Tbody>
              {rows.map((order) => (
                <Table.Tr key={order.id}>
                  <Table.Td className="saved-orders-number">{order.order_id}</Table.Td>
                  <Table.Td>{order.purchase_date}</Table.Td>
                  <Table.Td>{order.tracking_id}</Table.Td>
                  <Table.Td>{order.customer_name}</Table.Td>
                  <Table.Td>
                    {[order.dest_street, order.dest_state, order.dest_zip]
                      .filter(Boolean)
                      .join(', ')}
                  </Table.Td>
                  <Table.Td style={{ textAlign: 'right' }}>{formatMoney(order.refund)}</Table.Td>
                  <Table.Td style={{ textAlign: 'right' }}>
                    <Group gap={4} justify="flex-end" wrap="nowrap">
                      <Tooltip label="View" withArrow>
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          size="sm"
                          aria-label={`View ${order.order_id}`}
                          disabled={working}
                          onClick={() => handleView(order)}
                        >
                          <IconEye size={16} stroke={1.5} />
                        </ActionIcon>
                      </Tooltip>
                      <Tooltip label="Edit" withArrow>
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          size="sm"
                          aria-label={`Edit ${order.order_id}`}
                          disabled={working}
                          onClick={() => handleEdit(order)}
                        >
                          <IconPencil size={16} stroke={1.5} />
                        </ActionIcon>
                      </Tooltip>
                      <Tooltip label="Download" withArrow>
                        <ActionIcon
                          variant="subtle"
                          color="gray"
                          size="sm"
                          aria-label={`Download ${order.order_id}`}
                          disabled={working}
                          onClick={() => handleDownload(order)}
                        >
                          {downloadingId === order.id ? (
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
                            aria-label={`Delete ${order.order_id}`}
                            disabled={working}
                            onClick={() => handleDelete(order)}
                          >
                            <IconTrash size={16} stroke={1.5} />
                          </ActionIcon>
                        </Tooltip>
                      */}
                    </Group>
                  </Table.Td>
                </Table.Tr>
              ))}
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
        title={viewing?.order_id || 'Order'}
        size="90vw"
        yOffset="2dvh"
        xOffset="5vw"
      >
        {viewing && <OrderPreview order={orderToDraft(viewing)} />}
      </Modal>
    </Paper>
  )
}

export default SavedOrdersPage
