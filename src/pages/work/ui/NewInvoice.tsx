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
import {
  counted,
  fullDate,
  dayAndMonth,
  toDay,
  useNow,
} from '@/shared/lib/index.ts';
import { Check, Dialog, Fold } from '@/shared/ui/index.ts';
import { usePlannerLink } from '@/widgets/section-tabs/index.ts';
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
  const link = usePlannerLink();
  const today = toDay(useNow());
  const [out, setOut] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');
  const entries = unbilledOf(planner, project.id);
  const chosen = entries.filter(({ id }) => !out.includes(id));
  const days = chosen.map((entry) => entry.date).sort();
  const first = days[0],
    last = days.at(-1);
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
    void navigate(link(pathTo.invoice(answer.id)));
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
          {first && last && (
            <p className="invoice-selection" role="status">
              {counted(chosen.length, 'entry', 'entries')} · {fullDate(first)}
              {last !== first && ' – ' + fullDate(last)} ·{' '}
              <b>{money(invoiceTotal(invoice), invoice.currency)}</b>
            </p>
          )}
          <table className="number-table invoice-preview">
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
        <Fold
          title={`Choose the time: ${chosen.length} of ${counted(entries.length, 'entry', 'entries')}`}
          className="invoice-time"
        >
          {() => (
            <ul>
              {entries.map((entry) => (
                <li key={entry.id}>
                  <Check
                    checked={!out.includes(entry.id)}
                    onChange={(on) =>
                      setOut(
                        on
                          ? out.filter((id) => id !== entry.id)
                          : [...out, entry.id],
                      )
                    }
                  >
                    <span>
                      {entry.note.trim() || project.name}
                      <small>
                        {dayAndMonth(entry.date)},{' '}
                        {lengthLabel(entryMinutes(entry))}
                      </small>
                    </span>
                  </Check>
                </li>
              ))}
            </ul>
          )}
        </Fold>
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
