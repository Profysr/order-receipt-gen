import {
  DEFAULT_SENDER_NAME,
  computeTotals,
  formatDate,
} from "../../../shared/order.js";
import AmazonHeader from "./components/OrderPreview/Header.jsx";
import OrderDetails from "./components/OrderPreview/OrderDetails.jsx";
import { Proceeds } from "./components/OrderPreview/SideTable.jsx";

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
  const carrier =
    String(order.shippingService || "")
      .trim()
      .split(/\s+/)[0] || "USPS";

  return (
    <div className="order-preview">
      {/* 1. Global header */}
      <AmazonHeader
        senderName={senderName}
        marketplace="United States"
        accountHealth="Healthy"
        activeHref="/amazonsell/orders/all"
        onMenuClick={() => console.log("Menu clicked")}
        onEditClick={() => console.log("Edit navigation clicked")}
      />

      <div className="sc-nav-spacer" />

      <div className="a-container no-top-padding sc-page">
        {/* 4 + 5. Order details header, order summary and shipping address */}
        <OrderDetails order={order} />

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
