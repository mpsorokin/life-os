import {
  invoiceTotal,
  lineAmount,
  money,
  type Invoice,
} from '@/entities/planner/index.ts';
import { dayAndMonth } from '@/shared/lib/index.ts';

const fullDate = (day: string) => `${dayAndMonth(day)} ${day.slice(0, 4)}`;

// White paper in any theme: it looks the same on the screen and in print.
export default function InvoiceSheet({ invoice }: { invoice: Invoice }) {
  const sum = (cents: number) => money(cents, invoice.currency);
  return (
    <article className="sheet" aria-label="How the invoice will print">
      <header>
        <h2>Invoice {invoice.number}</h2>
        <p>
          {fullDate(invoice.date)}
          {invoice.due && (
            <>
              <br />
              due {fullDate(invoice.due)}
            </>
          )}
        </p>
      </header>
      <div className="sheet-sides">
        <div>
          <h3>From</h3>
          <p>{invoice.from || '—'}</p>
        </div>
        <div>
          <h3>To</h3>
          <p>{invoice.to || '—'}</p>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>Description</th>
            <th>Qty</th>
            <th>Price</th>
            <th>Amount</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line) => (
            <tr key={line.id}>
              <td>{line.title}</td>
              <td>
                {line.quantity.toLocaleString('en')} {line.unit}
              </td>
              <td>{sum(line.price)}</td>
              <td>{sum(lineAmount(line))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sheet-total">
        Total <b>{sum(invoiceTotal(invoice))}</b>
      </p>
      {invoice.note && <p className="sheet-note">{invoice.note}</p>}
    </article>
  );
}
