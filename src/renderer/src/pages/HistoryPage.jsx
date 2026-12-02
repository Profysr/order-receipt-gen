import { useCallback, useEffect, useState } from 'react'
import { Button, Table, Text, Alert, Pagination, Group } from '@mantine/core'
import { IconEdit, IconTrash } from '@tabler/icons-react'

export default function HistoryPage({ onEdit }) {
  const [orders, setOrders] = useState([])
  const [page, setPage] = useState(1)
  const [loading, setLoading] = useState(false)
  const [error, setError] = useState('')

  const load = useCallback(async () => {
    setLoading(true)
    try {
      const rows = await window.orderApi.listOrders({ page, pageSize: 15 })
      setOrders(rows)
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
    <div style={{ padding: 24 }}>
      <Group justify="space-between" align="center" mb="md">
        <Text>Order history</Text>
        <Button onClick={load} size="xs" leftSection={<IconEdit size={14} />}>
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
              <th>Grand total</th>
              <th>Created</th>
              <th style={{ textAlign: 'center' }}>Actions</th>
            </tr>
          </thead>
          <tbody>
            {orders.map((order) => (
              <tr key={order.id}>
                <td>{order.orderNumber}</td>
                <td>{order.trackingNumber}</td>
                <td>{order.buyerName}</td>
                <td>${(order.grandTotal / 100).toFixed(2)}</td>
                <td>{new Date(order.created_at).toLocaleString()}</td>
                <td style={{ textAlign: 'center' }}>
                  <Button size="xs" variant="default" onClick={() => onEdit(order)} leftSection={<IconEdit size={12} />} compact>
                    Edit
                  </Button>{' '}
                  <Button size="xs" variant="default" color="red" onClick={() => handleDelete(order.id)} leftSection={<IconTrash size={12} />} compact>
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
        total={50}
        page={page}
        onPageChange={setPage}
        visiblePages={5}
        size="sm"
      />
    </div>
  )
}
