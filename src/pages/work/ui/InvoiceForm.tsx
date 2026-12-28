import type { Invoice, InvoiceLine } from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import CurrencySelect from './CurrencySelect.tsx';
import DecimalInput from './DecimalInput.tsx';

interface Props {
  invoice: Invoice;
  isTaken: boolean; // another invoice has its number
  onChange: (change: Partial<Invoice>) => void;
  onRemoveLine: (line: InvoiceLine) => void;
  onRemove: () => void;
}

// Every change is saved at once, there is no save button.
export default function InvoiceForm(props: Props) {
  const { invoice, isTaken, onChange, onRemoveLine, onRemove } = props;
  const { lines } = invoice;
  const patchLine = (id: string, change: Partial<InvoiceLine>) =>
    onChange({
      lines: lines.map((line) =>
        line.id === id ? { ...line, ...change } : line,
      ),
    });

  return (
    <section
      className="card form invoice-form"
      aria-label="Invoice details"
      data-noprint
    >
      <label className="form-check">
        <input
          type="checkbox"
          checked={invoice.paid}
          onChange={(event) => onChange({ paid: event.target.checked })}
        />
        Paid
      </label>
      <div className="form-pair">
        <label>
          Number
          <input
            value={invoice.number}
            aria-invalid={isTaken || undefined}
            aria-describedby={isTaken ? 'invoice-taken' : undefined}
            onChange={(event) => onChange({ number: event.target.value })}
          />
        </label>
        <CurrencySelect
          value={invoice.currency}
          onChange={(currency) => onChange({ currency })}
        />
      </div>
      {isTaken && (
        <p id="invoice-taken" role="alert">
          Another invoice has this number already.
        </p>
      )}
      <div className="form-pair">
        <label>
          Date
          <input
            type="date"
            value={invoice.date}
            onChange={({ target: { value } }) =>
              value && onChange({ date: value })
            }
          />
        </label>
        <label>
          Due date
          <input
            type="date"
            value={invoice.due ?? ''}
            onChange={(event) => onChange({ due: event.target.value || null })}
          />
        </label>
      </div>
      <label>
        From
        <textarea
          value={invoice.from}
          placeholder="Name and bank details. The next invoice fills them in by itself"
          onChange={(event) => onChange({ from: event.target.value })}
        />
      </label>
      <label>
        To
        <textarea
          value={invoice.to}
          onChange={(event) => onChange({ to: event.target.value })}
        />
      </label>
      <fieldset>
        <legend>For what</legend>
        <ul>
          {lines.map((line, i) => (
            <li key={line.id}>
              <input
                aria-label={`Line ${i + 1}: description`}
                placeholder="Description"
                value={line.title}
                onChange={(event) =>
                  patchLine(line.id, { title: event.target.value })
                }
              />
              <div>
                <DecimalInput
                  label={`Line ${i + 1}: quantity`}
                  value={line.quantity}
                  onChange={(quantity) =>
                    patchLine(line.id, {
                      quantity: quantity ?? 0,
                      minutes: undefined, // typed, so it is no tracked time
                    })
                  }
                />
                <select
                  aria-label={`Line ${i + 1}: unit`}
                  value={line.unit}
                  onChange={(event) =>
                    patchLine(line.id, {
                      unit: event.target.value === 'h' ? 'h' : 'pcs',
                    })
                  }
                >
                  <option>h</option>
                  <option>pcs</option>
                </select>
                <DecimalInput
                  label={`Line ${i + 1}: price`}
                  value={line.price}
                  scale={100}
                  onChange={(price) =>
                    patchLine(line.id, { price: price ?? 0 })
                  }
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Delete line ${i + 1}`}
                  onClick={() => onRemoveLine(line)}
                >
                  <Icon name="x" />
                </button>
              </div>
            </li>
          ))}
        </ul>
        <button
          type="button"
          className="add"
          onClick={() =>
            onChange({
              lines: [
                ...lines,
                { id: uid(), title: '', quantity: 1, unit: 'pcs', price: 0 },
              ],
            })
          }
        >
          <Icon name="plus" />
          Add a line
        </button>
      </fieldset>
      <label>
        Note
        <textarea
          value={invoice.note}
          onChange={(event) => onChange({ note: event.target.value })}
        />
      </label>
      <button type="button" className="btn soft" onClick={onRemove}>
        Delete the invoice
      </button>
    </section>
  );
}
