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
    <article className="sheet" aria-label="Как будет напечатан счёт">
      <header>
        <h2>Счёт {invoice.number}</h2>
        <p>
          от {fullDate(invoice.date)}
          {invoice.due && (
            <>
              <br />
              оплатить до {fullDate(invoice.due)}
            </>
          )}
        </p>
      </header>
      <div className="sheet-sides">
        <div>
          <h3>От кого</h3>
          <p>{invoice.from || '—'}</p>
        </div>
        <div>
          <h3>Кому</h3>
          <p>{invoice.to || '—'}</p>
        </div>
      </div>
      <table>
        <thead>
          <tr>
            <th>За что</th>
            <th>Кол-во</th>
            <th>Цена</th>
            <th>Сумма</th>
          </tr>
        </thead>
        <tbody>
          {invoice.lines.map((line) => (
            <tr key={line.id}>
              <td>{line.title}</td>
              <td>
                {line.quantity.toLocaleString('ru-RU')} {line.unit}
              </td>
              <td>{sum(line.price)}</td>
              <td>{sum(lineAmount(line))}</td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="sheet-total">
        Итого <b>{sum(invoiceTotal(invoice))}</b>
      </p>
      {invoice.note && <p className="sheet-note">{invoice.note}</p>}
    </article>
  );
}
