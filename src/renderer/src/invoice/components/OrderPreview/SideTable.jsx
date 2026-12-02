import { formatMoney, itemSubtotal } from "../../../../../shared/order";

export function Proceeds({ item, totals }) {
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