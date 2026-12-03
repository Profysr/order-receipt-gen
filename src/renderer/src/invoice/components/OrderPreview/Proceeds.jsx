import { formatMoney, itemSubtotal } from "../../../../../shared/order.js";

/* Per-item proceeds cell: item subtotal, tax and refund. Built from the
 * captured Seller Central markup (code/complete.html).
 */
export default function Proceeds({ item, totals }) {
  const subtotal = itemSubtotal(item);

  return (
    <div>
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
    </div>
  );
}
