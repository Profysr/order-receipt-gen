import { DEFAULT_SENDER_NAME, computeTotals } from "../../../shared/order.js";
import "./fonts.css";
import AmazonHeader from "./components/OrderPreview/Header.jsx";
import MoreDetails from "./components/OrderPreview/MoreDetails.jsx";
import OrderContents from "./components/OrderPreview/OrderContents.jsx";
import OrderDetails from "./components/OrderPreview/OrderDetails.jsx";
import PackageInfo from "./components/OrderPreview/PackageInfo.jsx";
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
            <OrderContents items={items} totals={totals} />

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
