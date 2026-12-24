import {
  CURRENCIES,
  CURRENCY_IDS,
  type Invoice,
  type InvoiceLine,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import DecimalInput from './DecimalInput.tsx';

interface Props {
  invoice: Invoice;
  onChange: (change: Partial<Invoice>) => void;
  onRemove: () => void;
}

// Every change is saved at once, there is no save button.
export default function InvoiceForm({ invoice, onChange, onRemove }: Props) {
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
      aria-label="Данные счёта"
      data-noprint
    >
      <label className="form-check">
        <input
          type="checkbox"
          checked={invoice.paid}
          onChange={(event) => onChange({ paid: event.target.checked })}
        />
        Оплачен
      </label>
      <div className="form-pair">
        <label>
          Номер
          <input
            value={invoice.number}
            onChange={(event) => onChange({ number: event.target.value })}
          />
        </label>
        <label>
          Валюта
          <select
            value={invoice.currency}
            onChange={({ target: { value } }) =>
              onChange({
                currency: CURRENCY_IDS.find((id) => id === value) ?? 'RUB',
              })
            }
          >
            {CURRENCY_IDS.map((id) => (
              <option key={id} value={id}>
                {CURRENCIES[id]} {id}
              </option>
            ))}
          </select>
        </label>
      </div>
      <div className="form-pair">
        <label>
          Дата
          <input
            type="date"
            value={invoice.date}
            onChange={({ target: { value } }) =>
              value && onChange({ date: value })
            }
          />
        </label>
        <label>
          Оплатить до
          <input
            type="date"
            value={invoice.due ?? ''}
            onChange={(event) => onChange({ due: event.target.value || null })}
          />
        </label>
      </div>
      <label>
        От кого
        <textarea
          value={invoice.from}
          placeholder="Имя и реквизиты. В следующий счёт подставятся сами"
          onChange={(event) => onChange({ from: event.target.value })}
        />
      </label>
      <label>
        Кому
        <textarea
          value={invoice.to}
          onChange={(event) => onChange({ to: event.target.value })}
        />
      </label>
      <fieldset>
        <legend>За что</legend>
        <ul>
          {lines.map((line, i) => (
            <li key={line.id}>
              <input
                aria-label={`Строка ${i + 1}: описание`}
                placeholder="Описание"
                value={line.title}
                onChange={(event) =>
                  patchLine(line.id, { title: event.target.value })
                }
              />
              <div>
                <DecimalInput
                  label={`Строка ${i + 1}: количество`}
                  value={line.quantity}
                  onChange={(quantity) =>
                    patchLine(line.id, { quantity: quantity ?? 0 })
                  }
                />
                <select
                  aria-label={`Строка ${i + 1}: единица`}
                  value={line.unit}
                  onChange={(event) =>
                    patchLine(line.id, {
                      unit: event.target.value === 'ч' ? 'ч' : 'шт',
                    })
                  }
                >
                  <option>ч</option>
                  <option>шт</option>
                </select>
                <DecimalInput
                  label={`Строка ${i + 1}: цена`}
                  value={line.price}
                  scale={100}
                  onChange={(price) =>
                    patchLine(line.id, { price: price ?? 0 })
                  }
                />
                <button
                  type="button"
                  className="icon-button"
                  aria-label={`Удалить строку ${i + 1}`}
                  onClick={() =>
                    onChange({ lines: lines.filter((l) => l.id !== line.id) })
                  }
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
                { id: uid(), title: '', quantity: 1, unit: 'шт', price: 0 },
              ],
            })
          }
        >
          <Icon name="plus" />
          Добавить строку
        </button>
      </fieldset>
      <label>
        Примечание
        <textarea
          value={invoice.note}
          onChange={(event) => onChange({ note: event.target.value })}
        />
      </label>
      <button type="button" className="btn soft" onClick={onRemove}>
        Удалить счёт
      </button>
    </section>
  );
}
