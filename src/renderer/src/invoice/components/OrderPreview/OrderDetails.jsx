import { formatDate, formatOrderId } from "../../../../../shared/order.js";
import usFlag from "./us-flag.png";
import "./OrderDetails.css";

function firstWord(value) {
  return (
    String(value ?? "")
      .trim()
      .split(/\s+/)[0] || "—"
  );
}

function SummaryRow({ id, label, value, highlight = false }) {
  return (
    <tr>
      <td
        data-test-id={`${id}-key`}
        className="a-text-left order-summary-key-column-width"
      >
        <span className="a-color-tertiary">
          <span>{label}</span>:
        </span>
      </td>
      <td
        className={
          highlight
            ? "a-color-state a-text-left a-align-bottom a-text-bold"
            : "a-text-left a-align-bottom"
        }
      >
        <span data-test-id={`${id}-value`}>{value}</span>
      </td>
    </tr>
  );
}

export default function OrderDetails({ order = {} }) {
  const customerName = order.customerName || "—";
  const address = [
    order.destStreet ? `${order.destStreet},` : "",
    order.destState,
    order.destZip,
  ]
    .filter(Boolean)
    .join(" ");

  return (
    <div className="order-details">
      {/* Header: order id + page actions */}
      <div className="a-row a-spacing-medium">
        <div className="a-column a-span12">
          <div className="a-section a-spacing-medium a-spacing-top-extra-large">
            <div className="a-row a-spacing-mini">
              <div className="a-column a-span12">
                <span
                  data-test-id="order-details-label"
                  className="a-size-extra-large"
                >
                  <span>Order details</span>
                </span>
                <span>&nbsp;</span>
                <span>&nbsp;</span>
                <span data-test-id="order-id-label">
                  <span>Order ID: #</span>
                  <span>&nbsp;</span>
                </span>
                <span
                  data-test-id="order-id-value"
                  dir="ltr"
                  className="a-text-bold"
                >
                  {formatOrderId(order.orderId) || "—"}
                </span>
                <span>
                  <i
                    data-test-id="your-seller-order-seperator"
                    className="a-icon a-icon-text-separator"
                  />
                  <span
                    data-test-id="your-seller-order-label"
                    className="a-size-base"
                  >
                    <span>Your Seller Order ID: #</span>
                  </span>
                  <span>&nbsp;</span>
                  <span>
                    <a className="a-color-link" href="#order-preview">
                      <span data-test-id="your-seller-order-edit-button">
                        <span>Edit</span>
                      </span>
                    </a>
                  </span>
                </span>
              </div>
            </div>

            <div className="a-row">
              <div className="a-column a-span6">
                <span
                  data-test-id="backto-list-orders-button"
                  className="a-button a-button-search"
                >
                  <span className="a-button-inner">
                    <span className="a-button-text" aria-hidden="true">
                      Go back to order list
                    </span>
                  </span>
                </span>
              </div>

              <div
                data-test-id="order-details-header-action-buttons"
                className="a-column a-span6 a-text-right a-span-last"
              >
                <span
                  data-test-id="print-packing-slip-button"
                  className="a-button"
                >
                  <span className="a-button-inner">
                    <span className="a-button-text">Print packing slip</span>
                  </span>
                </span>
                <span data-test-id="refund-order-button" className="a-button">
                  <span className="a-button-inner">
                    <span className="a-button-text">Refund Order</span>
                  </span>
                </span>
                <span
                  data-test-id="plugin-button-requestAReview"
                  className="a-button"
                >
                  <span className="a-button-inner">
                    <span className="a-button-text">Request a review</span>
                  </span>
                </span>
              </div>
            </div>
          </div>
        </div>
      </div>

      {/* Order summary + ship to */}
      <div className="a-row a-spacing-small a-spacing-top-small">
        <div className="a-column a-span7">
          <div>
            <div className="a-section">
              <div className="a-box">
                <div className="a-box-inner">
                  <span
                    data-test-id="order-summary-label"
                    className="a-size-medium a-text-bold"
                  >
                    <span>Order summary</span>
                  </span>
                  <br />
                  <br />

                  <div className="a-row">
                    <div className="a-column a-span7">
                      <table className="a-normal">
                        <tbody>
                          <SummaryRow
                            id="order-summary-shipby"
                            label="Ship by"
                            value={formatDate(order.shippingDate)}
                            highlight
                          />
                          <SummaryRow
                            id="order-summary-deliverby"
                            label="Deliver by"
                            value={formatDate(order.expectedDelivery)}
                          />
                          <SummaryRow
                            id="order-summary-purchase-date"
                            label="Purchase date"
                            value={formatDate(order.purchaseDate)}
                          />
                        </tbody>
                      </table>
                    </div>

                    <div className="a-column a-span5 a-span-last">
                      <table className="a-normal">
                        <tbody>
                          <SummaryRow
                            id="order-summary-shipping-service"
                            label="Shipping service"
                            value="Standard"
                          />
                          <SummaryRow
                            id="order-summary-fulfillment-channel"
                            label="Fulfillment"
                            value="Seller"
                          />
                          <SummaryRow
                            id="order-summary-sales-channel"
                            label="Sales channel"
                            value={
                              <>
                                Amazon.com&nbsp;
                                <img
                                  className="order-summary-flag"
                                  src={usFlag}
                                  alt="US"
                                />
                              </>
                            }
                          />
                        </tbody>
                      </table>
                    </div>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        <div className="a-column a-span5 a-span-last">
          <div>
            <div className="a-box">
              <div className="a-box-inner">
                <span
                  data-test-id="shipping-section-label"
                  className="a-size-medium a-text-bold"
                >
                  <span>Ship to</span>
                </span>
                <br />
                <br />

                <div className="a-row">
                  <div className="a-column a-span6">
                    <table className="a-normal">
                      <tbody>
                        <tr>
                          <td>
                            <span>
                              <span data-test-id="shipping-section-buyer-address">
                                <span>
                                  <strong>{customerName}</strong>
                                  <br />
                                </span>
                                <span>{address}</span>
                              </span>
                            </span>
                          </td>
                        </tr>
                        <tr>
                          <td>
                            <div>
                              <span data-test-id="shipping-section-buyer-address-type">
                                <span className="a-color-tertiary">
                                  <span>Address Type</span>:<span>&nbsp;</span>
                                  <span>&nbsp;</span>
                                </span>
                                Residential
                              </span>
                            </div>
                          </td>
                        </tr>
                      </tbody>
                    </table>
                  </div>

                  <div>
                    <div className="a-column a-span6 a-span-last">
                      <table className="a-normal a-spacing-block">
                        <tbody>
                          <tr>
                            <td
                              data-test-id="shipping-section-contact-buyer-key"
                              className="a-text-left"
                            >
                              <span className="a-color-tertiary">
                                <span>Contact Buyer</span>:
                              </span>
                            </td>
                            <td className="a-text-left a-align-bottom">
                              <span data-test-id="shipping-section-contact-buyer-value">
                                <b>
                                  <a
                                    data-test-id="buyer-name-with-link"
                                    className="a-color-link"
                                  >
                                    {firstWord(customerName)}
                                  </a>
                                </b>
                              </span>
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
      </div>
    </div>
  );
}
