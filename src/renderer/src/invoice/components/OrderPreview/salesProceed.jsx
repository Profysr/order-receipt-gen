import { formatMoney } from "../../../../../shared/order.js";
import "./salesProceed.css";

export function SalesProceed({ totals, customerName = "" }) {
  const buyer = String(customerName).trim().split(/\s+/)[0];
  const feedbackName = buyer && buyer !== "—" ? buyer : "The buyer";

  return (
    <div className="a-column a-span2 order-details-right-column a-span-last">
      <div className="a-row a-spacing-none order-details-bordered-box-sale-proceeds">
        <div className="a-row a-spacing-medium">
          <span className="a-size-medium a-text-bold">Sales proceeds</span>
        </div>

        <div className="a-row a-spacing-micro">
          <span className="a-color-tertiary">Payment methods:</span>
          <span>&nbsp;</span>
          <span className="a-color-tertiary">Standard</span>
        </div>

        <br />

        <table className="a-normal a-spacing-none">
          <tbody>
            <tr>
              <td>Items total:</td>
              <td className="a-text-right a-align-bottom">
                {formatMoney(totals.subtotal)}
              </td>
            </tr>
            <tr>
              <td>Tax total:</td>
              <td className="a-text-right a-align-bottom">
                {formatMoney(totals.tax)}
              </td>
            </tr>
            <tr>
              <td>Refunds total:</td>
              <td className="a-text-right a-align-bottom a-color-state">
                -{formatMoney(totals.refund)}
              </td>
            </tr>
          </tbody>
        </table>

        <hr className="a-divider-normal" />
      </div>

      <div className="a-row a-spacing-none order-details-bordered-box-notes-feedback order-details-margin-top">
        <span className="a-size-medium a-text-bold">Seller Notes</span>
        <br />
        <br />
        <div className="a-input-text-wrapper">
          <textarea
            className="sales-proceeds__notes"
            maxLength={256}
            placeholder="For your records only, will not be displayed to the buyer."
          />
        </div>
      </div>

      <div className="a-row a-spacing-none order-details-bordered-box-notes-feedback order-details-margin-top">
        <span className="a-size-medium a-text-bold">Manage Feedback</span>
        <hr />
        <div>
          {feedbackName} has not left you feedback for this order yet.
        </div>
      </div>
    </div>
  );
}
