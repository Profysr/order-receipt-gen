import Proceeds from "./Proceeds.jsx";
import ProductImage from "./ProductImage.jsx";
import { formatOrderId } from "../../../../../shared/order.js";
import "./OrderContents.css";

const PRODUCT_URL = "https://www.amazon.com/gp/product/";

const TRANSPARENCY_HINT =
  "This item is Transparency enabled. You are required to send us Transparency codes for this ASIN when you ship confirm this order.";

function ItemRow({ item, totals }) {
  const asin = item.asin;
  const productName = item.productName || "—";

  return (
    <tr>
      <td data-test-id="item-status-cell">
        <div>
          <div data-test-id="item-status-label">
            {/* The form captures no status; Amazon shows the shipped state here. */}
            <span className="main-status shipped-status">
              <span>
                <span>Shipped</span>
              </span>
            </span>
          </div>
          <div />
        </div>
      </td>

      <td>
        <ProductImage item={item} />
      </td>

      <td>
        <div className="myo-list-orders-product-name-cell">
          <div>
            <div>
              {asin ? (
                <a
                  className="a-color-link"
                  href={`${PRODUCT_URL}${asin}`}
                  target="_blank"
                  rel="noreferrer"
                >
                  <div className="more-info-column-word-wrap-break-word">
                    {productName}
                  </div>
                </a>
              ) : (
                <div className="more-info-column-word-wrap-break-word">
                  {productName}
                </div>
              )}
            </div>
          </div>

          <div className="product-name-column-word-wrap-break-all">
            <div>
              <span>ASIN</span>: <b>{asin || "—"}</b>
            </div>
          </div>

          <div className="product-name-column-word-wrap-break-all">
            <div>
              <span>SKU</span>: {formatOrderId(item.sku) || "—"}
            </div>
          </div>

          {item.transparency && (
            <div>
              <span className="a-declarative">
                <span
                  className="a-popover-trigger a-declarative"
                  title={TRANSPARENCY_HINT}
                >
                  <i className="a-icon a-transparency-badge" />
                  <i className="a-icon a-icon-popover" />
                </span>
              </span>
            </div>
          )}
        </div>
      </td>

      <td>
        <div>
          <div>
            <span>Condition</span>: <span>New</span>
          </div>
        </div>
        <div className="more-info-column-word-wrap-break-word">
          <div>
            <span>Order Item ID</span>: {item.orderItemId || "—"}
          </div>
        </div>
      </td>

      <td>{item.quantity || 0}</td>

      <td className="a-text-right">
        <span>{item.unitPrice ? `$${item.unitPrice}` : "—"}</span>
      </td>

      <td>
        <Proceeds item={item} totals={totals} />
      </td>
    </tr>
  );
}

export default function OrderContents({ items = [], totals }) {
  return (
    <div className="order-contents">
      <div className="a-row a-spacing-none a-spacing-top-medium">
        <span className="a-size-medium a-text-bold">
          <span>Order contents</span>
        </span>
      </div>

      <div className="a-row a-spacing-large">
        <div>
          <table className="a-keyvalue">
            <thead>
              <tr>
                <th data-test-id="item-status-heading">
                  <div>
                    <span>Status</span>
                  </div>
                </th>
                <th data-test-id="item-image-heading">
                  <div>
                    <span>Image</span>
                  </div>
                </th>
                <th data-test-id="item-name-heading">
                  <div>
                    <span>Product name</span>
                  </div>
                </th>
                <th data-test-id="item-more-info-heading">
                  <div>
                    <span>More information</span>
                  </div>
                </th>
                <th data-test-id="item-quantity-heading" style={{ width: 80 }}>
                  <div>
                    <span>Quantity</span>
                  </div>
                </th>
                <th
                  data-test-id="item-unit-price-heading"
                  className="a-text-right"
                  style={{ width: 100 }}
                >
                  <div>
                    <span>Unit price</span>
                  </div>
                </th>
                <th data-test-id="item-proceeds-heading" style={{ width: 250 }}>
                  <div>
                    <span>Proceeds</span>
                  </div>
                </th>
              </tr>
            </thead>
            <tbody>
              {items.map((item, index) => (
                <ItemRow key={item.id ?? index} item={item} totals={totals} />
              ))}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
}
