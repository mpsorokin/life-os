import { useState } from 'react';
import { useNavigate } from 'react-router';
import {
  createInvoice,
  entryMinutes,
  hoursLabel,
  invoiceTotal,
  lengthLabel,
  lineAmounts,
  money,
  quantityLabel,
  sumMinutes,
  unbilledOf,
  type Planner,
  type Project,
} from '@/entities/planner/index.ts';
import { pathTo } from '@/shared/config/index.ts';
import { counted, dayAndMonth, toDay, useNow } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import { billTime } from '../model/addInvoice.ts';
import './invoices.css';

interface Props {
  planner: Planner;
  project: Project;
  onClose: () => void;
}

// What an invoice for a project would have in it. Until Create nothing is stored, and
// the time can still be billed.
export default function NewInvoice({ planner, project, onClose }: Props) {
  const navigate = useNavigate();
  const today = toDay(useNow());
  const [out, setOut] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const entries = unbilledOf(planner, project.id);
  const chosen = entries.filter(({ id }) => !out.includes(id));
  const ids = chosen.map(({ id }) => id);
  const after = createInvoice(planner, '', today, project.id, ids);
  const invoice = after === planner ? undefined : after.invoices.at(-1);
  const amounts = lineAmounts(invoice?.lines ?? []);

  const create = async () => {
    setBusy(true);
    setError('');
    const answer = await billTime(planner, today, project.id, ids);
    if ('error' in answer) {
      setBusy(false);
      setError(answer.error);
      return;
    }
    onClose();
    void navigate(pathTo.invoice(answer.id));
  };
  return (
    <Dialog title={`Invoice for “${project.name}”`} onClose={onClose}>
      {invoice ? (
        <>
          <p className="muted">
            {[`Number ${invoice.number}`, project.client]
              .filter(Boolean)
              .join(', ')}
            . The time below will be marked as billed.
          </p>
          <table className="invoice-preview">
            <thead>
              <tr>
                <th scope="col">Work</th>
                <th scope="col">Time</th>
                <th scope="col">Amount</th>
              </tr>
            </thead>
            <tbody>
              {invoice.lines.map((line, i) => (
                <tr key={line.id}>
                  <th scope="row">{line.title}</th>
                  <td>{quantityLabel(line)}</td>
                  <td>{money(amounts[i] ?? 0, invoice.currency)}</td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>{hoursLabel(sumMinutes(chosen))}</td>
                <td>{money(invoiceTotal(invoice), invoice.currency)}</td>
              </tr>
            </tfoot>
          </table>
        </>
      ) : (
        <p className="muted">
          {entries.length > 0
            ? 'No time is chosen.'
            : 'All the time of this project is billed.'}
        </p>
      )}
      {entries.length > 0 && (
        <details className="invoice-time">
          <summary>
            Choose the time: {chosen.length} of{' '}
            {counted(entries.length, 'entry', 'entries')}
          </summary>
          <ul>
            {entries.map((entry) => (
              <li key={entry.id}>
                <label className="form-check">
                  <input
                    type="checkbox"
                    checked={!out.includes(entry.id)}
                    onChange={(event) =>
                      setOut(
                        event.target.checked
                          ? out.filter((id) => id !== entry.id)
                          : [...out, entry.id],
                      )
                    }
                  />
                  <span>
                    {entry.note.trim() || project.name}
                    <small>
                      {dayAndMonth(entry.date)},{' '}
                      {lengthLabel(entryMinutes(entry))}
                    </small>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </details>
      )}
      {error && <p role="alert">{error}</p>}
      <div className="form-actions">
        <button
          type="button"
          className="btn"
          disabled={!invoice || busy}
          onClick={() => void create()}
        >
          Create the invoice
        </button>
        <button type="button" className="btn soft" onClick={onClose}>
          Cancel
        </button>
      </div>
    </Dialog>
  );
}
