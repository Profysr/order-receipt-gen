/**
 * OrderPreview — Amazon Seller Central order-details page preview.
 *
 * The markup mirrors the captured page (txt.html): the dark Seller Central
 * shell (header, icon bar, secondary nav), the order details canvas and
 * the footer. Styling is Amazon's own CSS, re-scoped under .order-preview
 * in invoice/order-preview.css.
 *
 * Receives a form draft (camelCase, from orderToDraft). Money values arrive
 * as "$X.XX" strings (fromCents). Product images arrive as base64 data URLs.
 * Static preview only: no Amazon interactivity.
 */
import {
  DEFAULT_SENDER_NAME,
  computeTotals,
  formatMoney,
  itemSubtotal,
} from "../../../shared/order.js";
import { Header } from "./components/OrderPreview/Header.jsx";
import { Proceeds } from "./components/OrderPreview/SideTable.jsx";

// Dates are stored as yyyy-mm-dd; parse them without a timezone shift.
function formatDate(value) {
  const text = String(value ?? "").trim();
  if (!text) return "—";
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(text);
  if (!match) return text;
  const date = new Date(
    Number(match[1]),
    Number(match[2]) - 1,
    Number(match[3]),
  );
  return date.toLocaleDateString("en-US", {
    weekday: "short",
    month: "short",
    day: "numeric",
    year: "numeric",
  });
}

function firstWord(value) {
  return (
    String(value ?? "")
      .trim()
      .split(/\s+/)[0] || "—"
  );
}

function ProductImage({ item }) {
  if (!item?.productImage)
    return <div className="preview-image preview-image--empty" />;
  return (
    <img
      className="preview-image"
      src={item.productImage}
      alt={item.productName || "Product"}
    />
  );
}

export default function OrderPreview({ order = null }) {
  if (!order) {
    return (
      <div className="order-preview">
        <div className="a-container sc-page">
          <div className="a-box">
            <div className="a-box-inner">No order selected</div>
          </div>
        </div>
      </div>
    );
  }

  const items = order.items || [];
  const totals = computeTotals(order);
  const senderName = order.senderName || DEFAULT_SENDER_NAME;
  const customerName = order.customerName || "—";
  const carrier =
    String(order.shippingService || "")
      .trim()
      .split(/\s+/)[0] || "USPS";
  const region = [order.destState, order.destZip].filter(Boolean).join(" ");

  return (
    <div className="order-preview">
      {/* 1. Global header */}
      <Header senderName={senderName} />

      <div className="sc-nav-spacer" />

      <div className="a-container no-top-padding sc-page">
        {/* 4. Order heading */}
        <div className="a-row a-spacing-medium">
          <div className="a-column a-span12">
            <div className="a-section a-spacing-medium a-spacing-top-extra-large">
              <div className="a-row a-spacing-mini">
                <div className="a-column a-span12">
                  <span className="a-size-extra-large">Order details</span>
                  {"  "}
                  <span>Order ID: #</span>
                  {"  "}
                  <span className="a-text-bold">{order.orderId || "—"}</span>
                  {"  "}
                  <span className="a-size-base">Your Seller Order ID: #</span>
                  {"  "}
                  <a href="#order-preview">Edit</a>
                </div>
              </div>

              <div className="a-row">
                <div className="a-column a-span6">
                  <span className="a-button a-button-search">
                    <span className="a-button-inner">
                      <span className="a-button-text">
                        Go back to order list
                      </span>
                    </span>
                  </span>
                </div>
                <div className="a-column a-span6 a-text-right a-span-last">
                  <span className="a-button">
                    <span className="a-button-inner">
                      <span className="a-button-text">Print packing slip</span>
                    </span>
                  </span>
                  <span className="a-button">
                    <span className="a-button-inner">
                      <span className="a-button-text">Refund Order</span>
                    </span>
                  </span>
                  <span className="a-button">
                    <span className="a-button-inner">
                      <span className="a-button-text">Request a review</span>
                    </span>
                  </span>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 5. Order summary and shipping address */}
        <div className="a-row a-spacing-small a-spacing-top-small">
          <div className="a-column a-span7">
            <div className="a-section">
              <div className="a-box">
                <div className="a-box-inner">
                  <span className="a-size-medium a-text-bold">
                    Order summary
                  </span>
                  <br />
                  <br />

                  <div className="a-row">
                    <div className="a-column a-span7">
                      <table className="a-normal">
                        <tbody>
                          <tr>
                            <td className="a-text-left order-summary-key-column-width">
                              <span className="a-color-tertiary">Ship by:</span>
                            </td>
                            <td className="a-text-left a-align-bottom a-color-state a-text-bold">
                              {formatDate(order.shippingDate)}
                            </td>
                          </tr>
                          <tr>
                            <td className="a-text-left order-summary-key-column-width">
                              <span className="a-color-tertiary">
                                Deliver by:
                              </span>
                            </td>
                            <td className="a-text-left a-align-bottom">
                              {formatDate(order.expectedDelivery)}
                            </td>
                          </tr>
                          <tr>
                            <td className="a-text-left order-summary-key-column-width">
                              <span className="a-color-tertiary">
                                Purchase date:
                              </span>
                            </td>
                            <td className="a-text-left a-align-bottom">
                              {formatDate(order.purchaseDate)}
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>

                    <div className="a-column a-span5 a-span-last">
                      <table className="a-normal">
                        <tbody>
                          <tr>
                            <td className="a-text-left order-summary-key-column-width">
                              <span className="a-color-tertiary">
                                Shipping service:
                              </span>
                            </td>
                            <td className="a-text-left a-align-bottom">
                              {order.shippingService || "—"}
                            </td>
                          </tr>
                          <tr>
                            <td className="a-text-left order-summary-key-column-width">
                              <span className="a-color-tertiary">
                                Fulfillment:
                              </span>
                            </td>
                            <td className="a-text-left a-align-bottom">
                              Seller
                            </td>
                          </tr>
                          <tr>
                            <td className="a-text-left order-summary-key-column-width">
                              <span className="a-color-tertiary">
                                Sales channel:
                              </span>
                            </td>
                            <td className="a-text-left a-align-bottom">
                              Amazon.com
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>

          <div className="a-column a-span5 a-span-last">
            <div className="a-section">
              <div className="a-box">
                <div className="a-box-inner">
                  <span className="a-size-medium a-text-bold">Ship to</span>
                  <br />
                  <br />

                  <div className="a-row">
                    <div className="a-column a-span6">
                      <table className="a-normal">
                        <tbody>
                          <tr>
                            <td>
                              <strong>{customerName}</strong>
                              <br />
                              {order.destStreet || "—"}
                              {region ? `, ${region}` : ""}
                              <br />
                              <br />
                              <span className="a-color-tertiary">
                                Address Type:
                              </span>{" "}
                              <strong>Residential</strong>
                            </td>
                          </tr>
                          <tr>
                            <td className="a-text-left">
                              <span className="a-color-tertiary">
                                Contact Buyer:
                              </span>
                            </td>
                            <td className="a-text-left a-align-bottom">
                              <b>{firstWord(customerName)}</b>
                            </td>
                          </tr>
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 6. More details */}
        <div className="a-row a-spacing-medium">
          <div className="a-column a-span12">
            <div className="a-box">
              <div className="a-box-inner">
                <span className="a-size-medium a-text-bold">More details</span>
                <br />
                <br />

                <div className="a-row">
                  <div className="a-column a-span4">
                    <div className="a-row">
                      <span className="a-color-tertiary">
                        Tax Collection Model:
                      </span>
                      <span>MarketplaceFacilitator</span>
                    </div>
                  </div>
                  <div className="a-column a-span4">
                    <div className="a-row">
                      <span className="a-color-tertiary">
                        Tax Collection Responsible Party:
                      </span>
                      <span>Amazon Services LLC</span>
                    </div>
                  </div>
                  <div className="a-column a-span4 a-span-last" />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* 7. Order contents */}
        <div className="a-row a-spacing-none a-spacing-top-medium">
          <span className="a-size-medium a-text-bold">Order contents</span>
        </div>

        <div className="a-row a-spacing-large">
          <div>
            <table className="a-keyvalue">
              <thead>
                <tr>
                  <th>Status</th>
                  <th>Image</th>
                  <th>Product name</th>
                  <th>More information</th>
                  <th style={{ width: 80 }}>Quantity</th>
                  <th className="a-text-right" style={{ width: 100 }}>
                    Unit price
                  </th>
                  <th style={{ width: 250 }}>Proceeds</th>
                </tr>
              </thead>
              <tbody>
                {items.map((item, index) => (
                  <tr key={item.id ?? index}>
                    {/* The form captures no status; Amazon shows the shipped state here. */}
                    <td>
                      <span className="main-status shipped-status">
                        <span>
                          <span>Shipped</span>
                        </span>
                      </span>
                    </td>

                    <td>
                      <ProductImage item={item} />
                    </td>

                    <td>
                      <div className="myo-list-orders-product-name-cell">
                        <div className="more-info-column-word-wrap-break-word">
                          {item.productName || "—"}
                        </div>
                        <div className="product-name-column-word-wrap-break-all">
                          ASIN: <b>{item.asin || "—"}</b>
                        </div>
                        <div className="product-name-column-word-wrap-break-all">
                          SKU: {item.sku || "—"}
                        </div>
                        <span className="a-button">
                          <span className="a-button-inner">
                            <span className="a-button-text">Transparency</span>
                          </span>
                        </span>
                      </div>
                    </td>

                    <td>
                      <div>
                        <span>Condition</span>: <span>New</span>
                      </div>
                      <div className="more-info-column-word-wrap-break-word">
                        Order Item ID: {item.orderItemId || "—"}
                      </div>
                    </td>

                    <td>{item.quantity || 0}</td>

                    <td className="a-text-right">
                      {item.unitPrice ? `$${item.unitPrice}` : "—"}
                    </td>

                    <td>
                      <Proceeds item={item} totals={totals} />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>

        {/* 8. Package section */}
        <div className="a-row a-spacing-medium a-spacing-top-medium">
          <div>
            <div className="a-section">
              <span className="a-size-medium a-text-bold">
                <span>Package</span> 1
              </span>

              <div className="a-box-group a-spacing-top-micro">
                {/* Package toolbar */}
                <div className="a-box a-color-alternate-background">
                  <div className="a-box-inner">
                    <div className="a-row">
                      <div className="a-column a-span2 a-text-right">
                        <span>Action on package 1</span>
                      </div>
                      <div className="a-column a-span10 a-span-last">
                        <span className="a-button">
                          <span className="a-button-inner">
                            <span className="a-button-text">Edit shipment</span>
                          </span>
                        </span>
                        <span className="a-button">
                          <span className="a-button-inner">
                            <span className="a-button-text">
                              Print packing slip
                            </span>
                          </span>
                        </span>
                      </div>
                    </div>
                  </div>
                </div>

                {/* Package shipping details */}
                <div className="a-box">
                  <div className="a-box-inner">
                    <div className="a-row">
                      <div>
                        <div className="a-column a-span2 a-text-right">
                          <span className="a-text-bold">Ship date</span>
                        </div>
                        <div className="a-column a-span3">
                          {formatDate(order.shippingDate)}
                        </div>
                      </div>
                    </div>

                    <div className="a-row">
                      <div>
                        <div className="a-column a-span2 a-text-right">
                          <span className="a-text-bold">Carrier</span>
                        </div>
                        <div className="a-column a-span3">{carrier}</div>
                      </div>
                      <div>
                        <div className="a-column a-span2 a-text-right">
                          <span className="a-text-bold">Tracking ID</span>
                        </div>
                        <div className="a-column a-span3">
                          {order.trackingId || "—"}
                        </div>
                      </div>
                    </div>

                    <div className="a-row">
                      <div>
                        <div className="a-column a-span2 a-text-right">
                          <span className="a-text-bold">Shipping service</span>
                        </div>
                        <div className="a-column a-span3">
                          {order.shippingService || "—"}
                        </div>
                      </div>
                      <div>
                        <div className="a-column a-span2 a-text-right">
                          <span className="a-text-bold">Ship from</span>
                        </div>
                        <div className="a-column a-span3">
                          {senderName}
                          {order.senderZip ? `, ${order.senderZip}` : ""}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            {/* 9. Package product details */}
            <div className="a-section a-spacing-top-base">
              <table className="a-keyvalue">
                <thead>
                  <tr>
                    <th>Image</th>
                    <th>Product name</th>
                    <th>More information</th>
                    <th style={{ width: 80 }}>Quantity</th>
                    <th style={{ width: 250 }}>Proceeds</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item, index) => (
                    <tr key={item.id ?? index}>
                      <td>
                        <ProductImage item={item} />
                      </td>

                      <td>
                        <div className="myo-list-orders-product-name-cell">
                          <div className="more-info-column-word-wrap-break-word">
                            {item.productName || "—"}
                          </div>
                          <div className="product-name-column-word-wrap-break-all">
                            ASIN: <b>{item.asin || "—"}</b>
                          </div>
                          <div className="product-name-column-word-wrap-break-all">
                            SKU: {item.sku || "—"}
                          </div>
                        </div>
                      </td>

                      <td>
                        <div>
                          <span>Condition</span>: <span>New</span>
                        </div>
                        <div className="more-info-column-word-wrap-break-word">
                          Order Item ID: {item.orderItemId || "—"}
                        </div>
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
        </div>
      </div>

      {/* 10. Footer */}
      <div className="ngs-footer">
        <span className="ngs-footer-policies">
          <span className="ngs-footer-copyright">
            © 1999-2026, Amazon.com, Inc. or its affiliates
          </span>
          {"  "}
          <span className="ngs-footer-copyright">Seller Central</span>
        </span>
      </div>
    </div>
  );
}
