/**
 * OrderPreview — Amazon-style order details rendered in a modal.
 *
 * Replicates the Amazon order-details page (see Screenshot_2-12-2026 and
 * txt.html in the amz/ root): header with Order summary + Ship to boxes,
 * More details, Order contents table, Package section.
 *
 * Receives a form draft (camelCase, from orderToDraft). Money values arrive
 * as "$X.XX" strings (fromCents). Product images arrive as base64 data URLs.
 */
import { computeTotals, formatMoney, itemSubtotal } from '../../../shared/order.js'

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

export default function OrderPreview({ order = null }) {
  if (!order) {
    return (
      <div className="order-preview" style={{ padding: 24, textAlign: 'center' }}>
        <div className="a-size-medium a-text-bold">No order selected</div>
      </div>
    )
  }

  const items = order.items || []
  const totals = computeTotals(order)

  return (
    <div className="order-preview" style={{ maxWidth: 980, margin: '0 auto', padding: 16 }}>
      {/* Header row: Order summary (left) | Ship to (right) */}
      <div className="a-row a-spacing-medium no-top-padding">
        <div className="a-column a-span7">
          <div className="a-box">
            <div className="a-box-inner">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span12">
                  <span className="a-size-medium a-text-bold">Order summary</span>
                </div>
              </div>
              <table className="a-normal a-spacing-none">
                <tbody>
                  <tr>
                    <td style={{ width: '120px' }}><span className="a-color-tertiary a-size-small">Ship by</span></td>
                    <td className="a-size-base">{formatDate(order.shippingDate)}</td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Deliver by</span></td>
                    <td className="a-size-base">{formatDate(order.expectedDelivery)}</td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Purchase date</span></td>
                    <td className="a-size-base">{formatDate(order.purchaseDate)}</td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Shipping service</span></td>
                    <td className="a-size-base">{order.shippingService || '—'}</td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Fulfillment</span></td>
                    <td className="a-size-base">Seller</td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Sales channel</span></td>
                    <td className="a-size-base">Amazon.com</td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>

        <div className="a-column a-span5 a-span-last">
          <div className="a-box">
            <div className="a-box-inner">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span12">
                  <span className="a-size-medium a-text-bold">Ship to</span>
                </div>
              </div>
              <table className="a-normal a-spacing-none">
                <tbody>
                  <tr>
                    <td className="a-size-base a-text-bold">{order.customerName || '—'}</td>
                  </tr>
                  <tr>
                    <td className="a-size-base">
                      <div className="a-size-base">{order.destStreet || '—'}</div>
                      <div className="a-size-base">
                        {[order.destState, order.destZip].filter(Boolean).join(' ') || '—'}
                      </div>
                    </td>
                  </tr>
                  <tr>
                    <td>
                      <span className="a-color-tertiary a-size-small">Contact Buyer:</span>{' '}
                      <span className="a-size-base a-color-link">{order.customerName || '—'}</span>
                    </td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Address Type:</span> <span className="a-size-base">Residential</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* More details */}
      <div className="a-row a-spacing-medium">
        <div className="a-column a-span12">
          <div className="a-box">
            <div className="a-box-inner">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span12">
                  <span className="a-size-medium a-text-bold">More details</span>
                </div>
              </div>
              <div className="a-row a-spacing-base">
                <div className="a-column a-span6">
                  <div className="a-row">
                    <span className="a-color-tertiary a-size-small">Tax Collection Model</span>:{' '}
                    <span className="a-size-base">MarketplaceFacilitator</span>
                  </div>
                </div>
                <div className="a-column a-span6 a-span-last">
                  <div className="a-row">
                    <span className="a-color-tertiary a-size-small">Tax Collection Responsible Party</span>:{' '}
                    <span className="a-size-base">Amazon Services LLC</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Order contents */}
      <div className="a-row a-spacing-medium">
        <div className="a-column a-span12">
          <div className="a-box">
            <div className="a-box-inner">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span12">
                  <span className="a-size-medium a-text-bold">Order contents</span>
                </div>
              </div>
              <table className="a-normal a-spacing-base">
                <thead>
                  <tr>
                    <th className="a-span2" style={{ width: '60px' }}>Image</th>
                    <th className="a-span5">Product name</th>
                    <th className="a-span5">More information</th>
                    <th className="a-span2 a-text-right" style={{ width: '80px' }}>Quantity</th>
                    <th className="a-span2 a-text-right" style={{ width: '100px' }}>Unit price</th>
                    <th className="a-span3 a-text-right" style={{ width: '160px' }}>Proceeds</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={item.id ?? index}>
                      <td className="a-span2">
                        {item.productImage ? (
                          <img
                            src={item.productImage}
                            alt={item.productName || 'Product'}
                            className="item-image"
                          />
                        ) : (
                          <div className="item-image" />
                        )}
                      </td>
                      <td className="a-span5">
                        <div className="a-size-base a-text-bold">{item.productName || '—'}</div>
                      </td>
                      <td className="a-span5">
                        <div className="a-size-small a-color-tertiary">Condition: New</div>
                        {item.orderItemId && (
                          <div className="a-size-small a-color-tertiary">Order Item ID: {item.orderItemId}</div>
                        )}
                        {item.asin && (
                          <div className="a-size-small a-color-tertiary">ASIN: {item.asin}</div>
                        )}
                        {item.sku && (
                          <div className="a-size-small a-color-tertiary">SKU: {item.sku}</div>
                        )}
                        <span className="a-size-small" style={{ color: '#0066c0', marginTop: 4, display: 'inline-block' }}>▾ transparency</span>
                      </td>
                      <td className="a-span2 a-text-right">
                        <div className="a-size-base">{item.quantity || 0}</div>
                      </td>
                      <td className="a-span2 a-text-right">
                        <div className="a-size-base">{item.unitPrice ? `$${item.unitPrice}` : '—'}</div>
                      </td>
                      <td className="a-span3 a-text-right">
                        <div className="a-size-base a-text-bold">Item subtotal: {formatMoney(itemSubtotal(item))}</div>
                        <div className="a-size-small a-color-tertiary">Tax: {formatMoney(totals.tax)}</div>
                        <div className="a-size-small a-color-state">Refund: -{formatMoney(itemSubtotal(item) + totals.tax)}</div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Package section */}
      <div className="a-row a-spacing-medium">
        <div className="a-column a-span12">
          <div className="a-box">
            <div className="a-box-inner">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span8">
                  <span className="a-size-medium a-text-bold">Package 1</span>
                </div>
                <div className="a-column a-span4 a-text-right">
                  <button className="a-button a-button-normal a-spacing-top-mini" style={{ marginRight: 8 }}>
                    <span className="a-button-inner"><span className="a-button-text">Edit shipment</span></span>
                  </button>
                  <button className="a-button a-button-normal a-spacing-top-mini">
                    <span className="a-button-inner"><span className="a-button-text">Print packing slip</span></span>
                  </button>
                </div>
              </div>
              <table className="a-normal a-spacing-none a-spacing-top-base">
                <tbody>
                  <tr>
                    <td style={{ width: '120px' }}><span className="a-color-tertiary a-size-small">Ship date</span></td>
                    <td className="a-size-base">{formatDate(order.shippingDate)}</td>
                    <td style={{ width: '140px' }}><span className="a-color-tertiary a-size-small">Tracking ID</span></td>
                    <td className="a-size-base">{order.trackingId || '—'}</td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Carrier</span></td>
                    <td className="a-size-base">USPS</td>
                    <td><span className="a-color-tertiary a-size-small">Ship from</span></td>
                    <td className="a-size-base">
                      {[order.senderName, order.senderZip].filter(Boolean).join(', ') || '—'}
                    </td>
                  </tr>
                  <tr>
                    <td><span className="a-color-tertiary a-size-small">Shipping service</span></td>
                    <td className="a-size-base">{order.shippingService || '—'}</td>
                    <td></td>
                    <td></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>

      {/* Order summary totals */}
      <div className="a-row a-spacing-medium">
        <div className="a-column a-span5 a-span-last">
          <div className="a-box order-details-bordered-box-sale-proceeds">
            <div className="a-box-inner">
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
                    <td className="a-text-right a-align-bottom"><span className="a-size-base">{formatMoney(totals.subtotal)}</span></td>
                  </tr>
                  <tr>
                    <td><span className="a-size-base">Tax</span></td>
                    <td className="a-text-right a-align-bottom"><span className="a-size-base">{formatMoney(totals.tax)}</span></td>
                  </tr>
                  <tr>
                    <td><span className="a-size-base a-text-bold">Grand total</span></td>
                    <td className="a-text-right a-align-bottom"><span className="a-size-base a-text-bold">{formatMoney(totals.refund)}</span></td>
                  </tr>
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </div>
    </div>
  )
}
