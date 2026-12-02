/**
 * OrderPreview — Amazon-style order details rendered in a modal.
 *
 * Receives a form draft (camelCase, from orderToDraft) and renders it to look
 * like an Amazon order-details page: header with order ID, two-column layout
 * with items on the left and the order-summary totals box on the right.
 *
 * Money values arrive as "$X.XX" strings (fromCents). Product images arrive
 * as base64 data URLs.
 */
export default function OrderPreview({ order = null }) {
  if (!order) {
    return (
      <div className="order-preview" style={{ padding: 24, textAlign: 'center' }}>
        <div className="a-size-medium a-text-bold">No order selected</div>
      </div>
    )
  }

  const items = order.items || []
  const itemTotal = (value, qty) => (Number(value || 0) * qty).toFixed(2)
  const grand = Number(order.grandTotal || 0)

  return (
    <div className="order-preview" style={{ maxWidth: 980, margin: '0 auto', padding: 16 }}>
      {/* Header: Order details + Order ID */}
      <div className="a-row a-spacing-medium a-spacing-top-extra-large no-top-padding">
        <div className="a-column a-span12">
          <div className="a-row a-spacing-mini">
            <div className="a-column a-span12">
              <span className="a-size-extra-large a-text-bold">Order details</span>
              <span className="a-size-base a-text-normal" style={{ marginLeft: 8 }}>Order ID: #{order.orderNumber || '—'}</span>
            </div>
          </div>
          <div className="a-row a-spacing-small a-spacing-top-small">
            <div className="a-column a-span6">
              <span className="a-size-base a-color-tertiary">Order date</span>
              <div className="a-size-base">{order.orderDate || '—'}</div>
            </div>
            <div className="a-column a-span6 a-text-right">
              <span className="a-size-base a-color-tertiary">Tracking number</span>
              <div className="a-size-base">{order.trackingNumber || '—'}</div>
            </div>
          </div>
        </div>
      </div>

      <div className="a-row a-spacing-medium">
        {/* Left column: items + buyer & shipping */}
        <div className="a-column a-span7">
          {/* Items table */}
          <div className="a-box a-spacing-medium">
            <div className="a-box-inner">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span12">
                  <span className="a-size-medium a-text-bold">Items</span>
                </div>
              </div>
              <table className="a-normal a-spacing-base">
                <thead>
                  <tr>
                    <th className="a-span2" style={{ width: '70px' }}>Image</th>
                    <th className="a-span5">Product</th>
                    <th className="a-span2 a-text-right" style={{ width: '70px' }}>Qty</th>
                    <th className="a-span3 a-text-right" style={{ width: '110px' }}>Unit price</th>
                    <th className="a-span3 a-text-right" style={{ width: '110px' }}>Item total</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={item.id ?? index}>
                      <td className="a-span2">
                        {item.productImage ? (
                          <img
                            src={item.productImage}
                            alt={item.product || 'Product'}
                            className="item-image"
                          />
                        ) : (
                          <div className="item-image" />
                        )}
                      </td>
                      <td className="a-span5">
                        <div className="a-size-base a-text-bold">{item.product || '—'}</div>
                        <div className="a-size-small a-color-tertiary">Item {index + 1}</div>
                      </td>
                      <td className="a-span2 a-text-right">
                        <div className="a-size-base">{item.quantity || 0}</div>
                      </td>
                      <td className="a-span3 a-text-right">
                        <div className="a-size-base">{item.price ? `$${item.price}` : '—'}</div>
                      </td>
                      <td className="a-span3 a-text-right">
                        <div className="a-size-base a-text-bold">
                          ${itemTotal(item.price, item.quantity)}
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          {/* Buyer & shipping */}
          <div className="a-box a-spacing-medium">
            <div className="a-box-inner">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span12">
                  <span className="a-size-medium a-text-bold">Buyer &amp; shipping</span>
                </div>
              </div>
              <table className="a-normal a-spacing-base">
                <tbody>
                  <tr>
                    <td style={{ width: '150px' }}>
                      <span className="a-color-tertiary a-size-small">Buyer name</span>
                    </td>
                    <td className="a-size-base">{order.buyerName || '—'}</td>
                  </tr>
                  <tr>
                    <td>
                      <span className="a-color-tertiary a-size-small">Shipping address</span>
                    </td>
                    <td className="a-size-base">
                      {order.shippingAddress ? order.shippingAddress.split('\n').map((line, i) => (
                        <div key={i} className="a-size-base">{line}</div>
                      )) : '—'}
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <span className="a-color-tertiary a-size-small">Payment method</span>
                    </td>
                    <td className="a-size-base">{order.paymentMethod || '—'}</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        {/* Right column: order summary (sales proceeds box) */}
        <div className="a-column a-span5 a-span-last">
          <div className="order-details-right-column order-details-bordered-box-sale-proceeds a-spacing-medium">
            <div className="a-row a-spacing-medium">
              <span className="a-size-medium a-text-bold">Order summary</span>
            </div>
            <div className="a-row a-spacing-micro">
              <span className="a-color-tertiary a-size-small">Items total</span>
            </div>
            <table className="a-normal a-spacing-none">
              <tbody>
                <tr>
                  <td><span className="a-size-base">Items total</span></td>
                  <td className="a-text-right a-align-bottom"><span className="a-size-base">${order.itemsTotal}</span></td>
                </tr>
                <tr>
                  <td><span className="a-size-base">Tax</span></td>
                  <td className="a-text-right a-align-bottom"><span className="a-size-base">${order.tax}</span></td>
                </tr>
                <tr>
                  <td><span className="a-size-base a-text-bold">Grand total</span></td>
                  <td className="a-text-right a-align-bottom"><span className="a-size-base a-text-bold">${order.grandTotal}</span></td>
                </tr>
              </tbody>
            </table>
            <hr className="a-divider a-spacing-small" />
            <div className="a-row a-spacing-none order-details-bordered-box-notes-feedback">
              <span className="a-size-medium a-text-bold">Seller notes</span>
              <br />
              <br />
              <div className="a-size-base a-color-tertiary">
                {order.shippingAddress ? 'Shipped to: ' + order.shippingAddress.split('\n')[0] : '—'}
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
