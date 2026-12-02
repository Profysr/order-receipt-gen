import { DEFAULT_SENDER_NAME, computeTotals } from "../../../shared/order.js";
import AmazonHeader from "./components/OrderPreview/Header.jsx";
import MoreDetails from "./components/OrderPreview/MoreDetails.jsx";
import OrderDetails from "./components/OrderPreview/OrderDetails.jsx";
import PackageInfo from "./components/OrderPreview/PackageInfo.jsx";
import ProductImage from "./components/OrderPreview/ProductImage.jsx";
import { SalesProceed } from "./components/OrderPreview/salesProceed.jsx";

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
        {/* Amazon grid: one row holding the main column (heading → package)
            and the sales proceeds sidebar as the last column. */}
        <div className="a-row a-spacing-medium">
          <div className="a-column a-span10">
            {/* 4 + 5. Order details header, order summary and shipping address */}
            <OrderDetails order={order} />

            {/* 6. More details */}
            <MoreDetails />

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
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>

            {/* 8 + 9. Package section and package product details */}
            <PackageInfo
              order={order}
              items={items}
              totals={totals}
              senderName={senderName}
            />
          </div>

          <SalesProceed totals={totals} customerName={order.customerName} />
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
