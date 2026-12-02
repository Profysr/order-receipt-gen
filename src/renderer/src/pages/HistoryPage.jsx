import { useCallback, useEffect, useState } from 'react'
import { Button, Table, Text, Alert, Pagination, Group } from '@mantine/core'
import { IconEdit, IconTrash } from '@tabler/icons-react'
import { formatMoney } from '../../../shared/order.js'

const PAGE_SIZE = 15

export default function HistoryPage({ onEdit }) {
  const [orders, setOrders] = useState([])
  const [total, setTotal] = useState(0)
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const [rows, count] = await Promise.all([
        window.orderApi.listOrders({ page, pageSize: PAGE_SIZE }),
        window.orderApi.countOrders()
      ])
      setOrders(rows)
      setTotal(count)
    } catch (err) {
      setError(err instanceof Error ? err.message : String(err))
    } finally {
      setLoading(false)
    }
  }, [page])

  useEffect(() => {
    load()
  }, [load])

  const handleDelete = async (id) => {
    if (!window.confirm('Delete this order?')) return
    try {
      await window.orderApi.deleteOrder(id)
      load()
    } catch (err) {
      alert(err instanceof Error ? err.message : String(err))
    }
  }

  if (error) {
    return <Alert color="red" title="Could not load history">{error}</Alert>
  }

  return (
    <div className="app-history-panel">
      <Group justify="space-between" align="center" mb="md">
        <Text>Order history ({total})</Text>
        <Button onClick={load} size="xs" variant="default">
          Refresh
        </Button>
      </Group>

      {loading && <Text>Loading...</Text>}

      {!loading && orders.length === 0 && <Text c="dimmed">No orders yet.</Text>}

      {!loading && orders.length > 0 && (
        <Table>
          <thead>
            <tr>
              <th>Order #</th>
              <th>Tracking #</th>
              <th>Buyer</th>
              <th>Items</th>
              <th>Grand total</th>
              <th>Created</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.order_number}</td>
                <td>{order.tracking_number}</td>
                <td>{order.buyer_name}</td>
                <td>{order.items.length}</td>
                <td>{formatMoney(order.grand_total)}</td>
                <td>{new Date(order.created_at).toLocaleString()}</td>
                <td style={{ textAlign: 'center' }}>
                  <Button
                    size="xs"
                    variant="default"
                    onClick={() => onEdit(order)}
                    leftSection={<IconEdit size={12} />}
                    compact
                  >
                    Edit
                  </Button>{' '}
                  <Button
                    size="xs"
                    variant="default"
                    color="red"
                    onClick={() => handleDelete(order.id)}
                    leftSection={<IconTrash size={12} />}
                    compact
                  >
                    Delete
                  </Button>
                </td>
              </tr>
            ))}
          </tbody>
        </Table>
      )}

      <Pagination
        mt="xl"
        total={Math.max(1, Math.ceil(total / PAGE_SIZE))}
        page={page}
        onPageChange={setPage}
        visiblePages={5}
        size="sm"
      />
    </div>
  )
}
