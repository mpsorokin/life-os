import {
  invoiceTotal,
  lineAmounts,
  money,
  quantityLabel,
  type Invoice,
} from '@/entities/planner/index.ts';
import { fullDate, usePrintName } from '@/shared/lib/index.ts';

// White paper in any theme: it looks the same on the screen and in print.
export default function InvoiceSheet({ invoice }: { invoice: Invoice }) {
  const client = invoice.to.trim().split('\n')[0];
  usePrintName(`Invoice ${invoice.number}${client ? `, ${client}` : ''}`);
  const amounts = lineAmounts(invoice.lines);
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
          {invoice.lines.map((line, i) => (
            <tr key={line.id}>
              <td>{line.title}</td>
              <td>{quantityLabel(line)}</td>
              <td>{sum(line.price)}</td>
              <td>{sum(amounts[i] ?? 0)}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="invoice-total">
        Total <b>{sum(invoiceTotal(invoice))}</b>
      </p>
      {invoice.note && <p className="sheet-note">{invoice.note}</p>}
    </article>
  );
}
