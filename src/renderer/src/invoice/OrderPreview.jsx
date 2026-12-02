/**
 * OrderPreview — placeholder for the Amazon-style order page.
 *
 * The real layout is built in a later cycle. For now it only proves that the
 * data reaches the component: whatever order is passed in shows up here.
 */
export default function OrderPreview({ order = null }) {
  return (
    <div style={{ padding: 24, textAlign: 'center' }}>
      <div style={{ fontSize: 28, fontWeight: 700, marginBottom: 8 }}>Hello World</div>
      {order ? (
        <div style={{ fontSize: 13, color: '#666' }}>
          Previewing order <strong>{order.orderNumber || order.order_number || '—'}</strong>
        </div>
      ) : (
        <div style={{ fontSize: 13, color: '#666' }}>No order selected</div>
      )}
    </div>
  )
}
