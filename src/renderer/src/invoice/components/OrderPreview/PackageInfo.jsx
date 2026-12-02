import {
  formatDate,
  formatMoney,
  itemSubtotal,
} from "../../../../../shared/order.js";
import ProductImage from "./ProductImage.jsx";
import "./PackageInfo.css";

const PRODUCT_URL = "https://www.amazon.com/gp/product/";

function Proceeds({ item, totals }) {
  const subtotal = itemSubtotal(item);

  return (
    <table className="a-normal a-spacing-none">
      <tbody>
        <tr>
          <td>
            <span className="a-color-tertiary">Item subtotal:</span>
          </td>
          <td className="a-text-right">{formatMoney(subtotal)}</td>
        </tr>
        <tr>
          <td>
            <span className="a-color-tertiary">Tax:</span>
          </td>
          <td className="a-text-right">{formatMoney(totals.tax)}</td>
        </tr>
        <tr>
          <td>
            <span className="a-color-tertiary">Refund:</span>
          </td>
          <td className="a-text-right a-color-state">
            -{formatMoney(subtotal + totals.tax)}
          </td>
        </tr>
      </tbody>
    </table>
  );
}

function Detail({ label, value, testId }) {
  return (
    <div>
      <div className="a-column a-span2 a-text-right">
        <span className="a-text-bold">{label}</span>
      </div>
      <div className="a-column a-span3">
        {testId ? <span data-test-id={testId}>{value}</span> : value}
      </div>
    </div>
  );
}

function PackageItem({ item, totals }) {
  const asin = item.asin;
  const productName = item.productName || "—";

  return (
    <tr>
      <td>
        <ProductImage item={item} />
      </td>

      <td>
        <div className="myo-list-orders-product-name-cell">
          <div className="more-info-column-word-wrap-break-word">
            {asin ? (
              <a
                className="a-color-link"
                href={`${PRODUCT_URL}${asin}`}
                target="_blank"
                rel="noreferrer"
              >
                {productName}
              </a>
            ) : (
              productName
            )}
          </div>
          <div className="product-name-column-word-wrap-break-all">
            ASIN: <b>{asin || "—"}</b>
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
  );
}

export default function PackageInfo({
  order,
  items = [],
  totals,
  senderName = "",
}) {
  const carrier =
    String(order?.shippingService || "")
      .trim()
      .split(/\s+/)[0] || "USPS";
  const shipFrom = `${senderName}${order?.senderZip ? `, ${order.senderZip}` : ""}`;

  return (
    <div className="a-row a-spacing-medium a-spacing-top-medium package-info">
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
                    <span>&nbsp;</span>
                  </div>
                  <div className="a-column a-span10 a-span-last">
                    <span className="a-button">
                      <span className="a-button-inner">
                        <span className="a-button-text">Edit shipment</span>
                      </span>
                    </span>
                    <span
                      data-test-id="print-packing-slip-button"
                      className="a-button"
                    >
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
                  <Detail
                    label="Ship date"
                    value={formatDate(order?.shippingDate)}
                  />
                </div>

                <div className="a-row">
                  <Detail label="Carrier" value={carrier} />
                  <Detail
                    label="Tracking ID"
                    value={order?.trackingId || "—"}
                    testId="tracking-id-value"
                  />
                </div>

                <div className="a-row">
                  <Detail
                    label="Shipping service"
                    value={order?.shippingService || "—"}
                  />
                  <Detail label="Ship from" value={shipFrom} />
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Package product details */}
        <div className="a-section a-spacing-top-base">
          <table className="a-keyvalue">
            <thead>
              <tr>
                <th data-test-id="package-item-image-heading">Image</th>
                <th data-test-id="package-item-name-heading">Product name</th>
                <th data-test-id="package-item-more-info-heading">
                  More information
                </th>
                <th
                  data-test-id="package-item-quantity-heading"
                  style={{ width: 80 }}
                >
                  Quantity
                </th>
                <th
                  data-test-id="package-item-proceeds-heading"
                  style={{ width: 250 }}
                >
                  Proceeds
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <PackageItem
                  key={item.id ?? index}
                  item={item}
                  totals={totals}
                />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
