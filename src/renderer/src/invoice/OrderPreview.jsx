/**
 * OrderPreview — Amazon-style order details page preview.
 *
 * Mirrors the gray structure in gray-structure.html (amz/ root): global
 * header, icon toolbar, secondary navigation, the order page (title + actions,
 * order summary, ship to, more details, order contents, package section) and
 * the page footer.
 *
 * Receives a form draft (camelCase, from orderToDraft). Money values arrive
 * as "$X.XX" strings (fromCents). Product images arrive as base64 data URLs.
 * Static preview only: no Amazon interactivity.
 */
import { DEFAULT_SENDER_NAME, computeTotals, formatMoney, itemSubtotal } from '../../../shared/order.js'

// Dates are stored as yyyy-mm-dd; parse them without a timezone shift.
function formatDate(value) {
  const text = String(value ?? '').trim()
  if (!text) return '—'
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text)
  if (!match) return text
  const date = new Date(Number(match[1]), Number(match[2]) - 1, Number(match[3]))
  return date.toLocaleDateString('en-US', {
    weekday: 'short',
    month: 'short',
    day: 'numeric',
    year: 'numeric'
  })
}

function firstWord(value) {
  return String(value ?? '').trim().split(/\s+/)[0] || '—'
}

function ProductImage({ item }) {
  if (!item?.productImage) return <div className="product-image" />
  return <img className="product-image" src={item.productImage} alt={item.productName || 'Product'} />
}

function Proceeds({ item, totals }) {
  const subtotal = itemSubtotal(item)
  return (
    <>
      <div className="proceeds">
        <span>Item subtotal:</span>
        <strong>{formatMoney(subtotal)}</strong>
      </div>
      <div className="proceeds">
        <span>Tax:</span>
        <strong>{formatMoney(totals.tax)}</strong>
      </div>
      <div className="proceeds">
        <span>Refund:</span>
        <strong>-{formatMoney(subtotal + totals.tax)}</strong>
      </div>
    </>
  )
}

export default function OrderPreview({ order = null }) {
  if (!order) {
    return (
      <div className="order-preview">
        <div className="page">
          <div className="panel" style={{ textAlign: 'center' }}>
            <strong>No order selected</strong>
          </div>
        </div>
      </div>
    )
  }

  const items = order.items || []
  const totals = computeTotals(order)
  const senderName = order.senderName || DEFAULT_SENDER_NAME
  const customerName = order.customerName || '—'
  const carrier = String(order.shippingService || '').trim().split(/\s+/)[0] || 'USPS'
  const region = [order.destState, order.destZip].filter(Boolean).join(' ')

  return (
    <div className="order-preview">
      {/* 1. Global header */}
      <header className="top-header">
        <span>☰</span>
        <div className="amazon-logo">amazon</div>
        <span>▣ {senderName}</span>
        <span>| United States ▼</span>
        <div className="header-divider" />
        <span className="health-badge">Healthy</span>
      </header>

      {/* 2. Icon toolbar */}
      <nav className="icon-toolbar">
        <div className="icon-placeholder" />
        <div className="header-divider" />
        <div className="icon-placeholder" />
        <div className="header-divider" />
        <div className="icon-placeholder" />
        <div className="header-divider" />
        <div className="icon-placeholder" />
        <div className="header-divider" />
        <div className="icon-placeholder" />
        <div className="header-divider" />
        <div className="icon-placeholder" />
      </nav>

      {/* 3. Secondary navigation */}
      <nav className="secondary-nav">
        <span>▮</span>
        <span>Manage products</span>
        <span>Manage orders</span>
        <span>Manage transactions</span>
        <span>Manage account health</span>
        <span>Feedback manager</span>
        <span>Manage A-Z claims</span>
        <span>Manage claims</span>
        <span>Performance notifications</span>
      </nav>

      <div className="nav-spacer" />

      <main className="page">
        {/* 4. Order heading */}
        <section className="order-heading">
          <div className="order-title-group">
            <h1 className="order-title">Order details</h1>
            <div className="order-meta">Order ID: # {order.orderId || '—'}</div>
            <span>|</span>
            <div className="order-meta">
              Your Seller Order ID: # <span>Edit</span>
            </div>
          </div>

          <div className="order-actions">
            <span className="button">Print packing slip</span>
            <span className="button">Refund Order</span>
            <span className="button">Request a review</span>
          </div>
        </section>

        <div className="back-button">
          <span className="button dark">Go back to order list</span>
        </div>

        {/* 5. Order summary and shipping address */}
        <section className="summary-grid">
          <div className="panel">
            <h2 className="panel-title">Order summary</h2>

            <div className="summary-details">
              <div className="detail-row">
                <span className="detail-label">Ship by:</span>
                <span className="detail-value">{formatDate(order.shippingDate)}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Shipping service:</span>
                <span className="detail-value">{order.shippingService || '—'}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Deliver by:</span>
                <span className="detail-value">{formatDate(order.expectedDelivery)}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Fulfillment:</span>
                <span className="detail-value">Seller</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Purchase date:</span>
                <span className="detail-value">{formatDate(order.purchaseDate)}</span>
              </div>

              <div className="detail-row">
                <span className="detail-label">Sales channel:</span>
                <span className="detail-value">Amazon.com</span>
              </div>
            </div>
          </div>

          <div className="panel">
            <h2 className="panel-title">Ship to</h2>

            <div className="ship-to-content">
              <div className="ship-address">
                <strong>{customerName}</strong>
                <br />
                {order.destStreet || '—'}
                {region ? `, ${region}` : ''}
                <br />
                <br />
                <span className="detail-label">Address Type:</span> <strong>Residential</strong>
              </div>

              <div>
                <span className="detail-label">Contact Buyer:</span> <strong>{firstWord(customerName)}</strong>
              </div>
            </div>
          </div>
        </section>

        {/* 6. More details */}
        <section className="panel more-details">
          <h2 className="panel-title">More details</h2>

          <div className="more-details-content">
            <div className="detail-row">
              <span className="detail-label">Tax Collection Model:</span>
              <strong>MarketplaceFacilitator</strong>
            </div>

            <div className="detail-row">
              <span className="detail-label">Tax Collection Responsible Party:</span>
              <strong>Amazon Services LLC</strong>
            </div>
          </div>
        </section>

        {/* 7. Order contents */}
        <section>
          <h2 className="section-heading">Order contents</h2>

          <div className="table-wrapper">
            <table className="product-table">
              <colgroup>
                <col style={{ width: '65px' }} />
                <col style={{ width: '80px' }} />
                <col style={{ width: '25%' }} />
                <col style={{ width: '22%' }} />
                <col style={{ width: '85px' }} />
                <col style={{ width: '90px' }} />
                <col style={{ width: '22%' }} />
              </colgroup>

              <thead>
                <tr>
                  <th>Status</th>
                  <th>Image</th>
                  <th>Product name</th>
                  <th>More information</th>
                  <th>Quantity</th>
                  <th>Unit price</th>
                  <th>Proceeds</th>
                </tr>
              </thead>

              <tbody>
                {items.map((item, index) => (
                  <tr key={item.id ?? index}>
                    {/* The form captures no status; Amazon shows the shipped state here. */}
                    <td>
                      <span className="status-placeholder">Shipped</span>
                    </td>

                    <td>
                      <ProductImage item={item} />
                    </td>

                    <td>
                      <div className="product-name">{item.productName || '—'}</div>
                      <div className="product-meta">
                        ASIN: <strong>{item.asin || '—'}</strong>
                        <br />
                        SKU: <strong>{item.sku || '—'}</strong>
                      </div>
                      <span className="button">Transparency</span>
                    </td>

                    <td>
                      Condition: New
                      <br />
                      Order Item ID:
                      <br />
                      {item.orderItemId || '—'}
                    </td>

                    <td>{item.quantity || 0}</td>

                    <td>{item.unitPrice ? `$${item.unitPrice}` : '—'}</td>

                    <td>
                      <Proceeds item={item} totals={totals} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* 8. Package section */}
        <section className="package-section">
          <h2 className="package-title">Package 1</h2>

          <div className="package-card">
            {/* Package toolbar */}
            <div className="package-toolbar">
              <strong>Action on package 1</strong>
              <span className="button">Edit shipment</span>
              <span className="button">Print packing slip</span>
            </div>

            {/* Package shipping details */}
            <div className="package-info">
              <div className="package-info-column">
                <div className="package-info-label">Ship date</div>
                <div className="package-info-value">{formatDate(order.shippingDate)}</div>

                <div className="package-info-label">Carrier</div>
                <div className="package-info-value">{carrier}</div>

                <div className="package-info-label">Shipping service</div>
                <div className="package-info-value">{order.shippingService || '—'}</div>
              </div>

              <div className="package-info-column">
                <div className="package-info-label">Tracking ID</div>
                <div className="package-info-value">{order.trackingId || '—'}</div>

                <div className="package-info-label">Ship from</div>
                <div className="package-info-value">
                  {senderName}
                  {order.senderZip ? `, ${order.senderZip}` : ''}
                </div>
              </div>
            </div>
          </div>

          {/* 9. Package product details */}
          <div className="package-products">
            <div className="table-wrapper">
              <table className="product-table">
                <colgroup>
                  <col style={{ width: '120px' }} />
                  <col style={{ width: '36%' }} />
                  <col style={{ width: '22%' }} />
                  <col style={{ width: '80px' }} />
                  <col style={{ width: '22%' }} />
                </colgroup>

                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Product name</th>
                    <th>More information</th>
                    <th>Quantity</th>
                    <th>Proceeds</th>
                  </tr>
                </thead>

                <tbody>
                  {items.map((item, index) => (
                    <tr key={item.id ?? index}>
                      <td>
                        <ProductImage item={item} />
                      </td>

                      <td>
                        <div className="product-name">{item.productName || '—'}</div>
                        <div className="product-meta">
                          ASIN: <strong>{item.asin || '—'}</strong>
                          <br />
                          SKU: <strong>{item.sku || '—'}</strong>
                        </div>
                      </td>

                      <td>
                        Condition: New
                        <br />
                        Order Item ID:
                        <br />
                        {item.orderItemId || '—'}
                      </td>

                      <td>{item.quantity || 0}</td>

                      <td>
                        <Proceeds item={item} totals={totals} />
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </section>
      </main>

      {/* 10. Footer */}
      <footer className="footer">
        <span>© 1999–2026, Amazon.com, Inc. or its affiliates</span>
        <span>Seller Central</span>
      </footer>
    </div>
  )
}
