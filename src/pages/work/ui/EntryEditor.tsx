import { useState, type SubmitEvent } from 'react';
import {
  changePlanner,
  changeWithUndo,
  removeEntry,
  saveEntry,
  spanFrom,
  type Planner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
import { uid } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';

// An entry without an id is not saved yet. Start and end are edited as HH:MM.
export type EntryDraft = Omit<TimeEntry, 'id' | 'start' | 'end'> & {
  id?: string;
  from: string;
  to: string;
};

interface Props {
  draft: EntryDraft;
  planner: Planner;
  onClose: () => void;
}

export default function EntryEditor({ draft, planner, onClose }: Props) {
  const [entry, setEntry] = useState(draft);
  const patch = (change: Partial<EntryDraft>) =>
    setEntry({ ...entry, ...change });
  const ready = entry.date && entry.from && entry.to;
  const invoice = planner.invoices.find(({ id }) => id === entry.invoice);

  const submit = (event: SubmitEvent) => {
    event.preventDefault();
    if (!ready) return;
    const { from, to, ...rest } = entry;
    const saved = {
      ...rest,
      ...spanFrom(entry.date, from, to),
      note: entry.note.trim(),
      id: entry.id ?? uid(),
    };
    changePlanner((p) => saveEntry(p, saved));
    onClose();
  };
  const remove = (id: string) => {
    changeWithUndo((p) => removeEntry(p, id), 'Запись удалена');
    onClose();
  };

  return (
    <Dialog
      title={entry.id ? 'Запись времени' : 'Новая запись'}
      onClose={onClose}
    >
      <form onSubmit={submit}>
        <label>
          Чем занимались
          <input
            autoFocus
            value={entry.note}
            onChange={(event) => patch({ note: event.target.value })}
          />
        </label>
        {invoice && (
          <p className="muted">
            Уже в счёте {invoice.number}. Правка здесь счёт не изменит.
          </p>
        )}
        <label>
          Проект
          <select
            value={entry.project ?? ''}
            onChange={(event) => patch({ project: event.target.value || null })}
          >
            <option value="">Без проекта</option>
            {planner.projects.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          День
          <input
            type="date"
            required
            value={entry.date}
            onChange={(event) => patch({ date: event.target.value })}
          />
        </label>
        <div className="form-pair">
          <label>
            Начало
            <input
              type="time"
              required
              value={entry.from}
              onChange={(event) => patch({ from: event.target.value })}
            />
          </label>
          <label>
            Конец
            <input
              type="time"
              required
              value={entry.to}
              onChange={(event) => patch({ to: event.target.value })}
            />
          </label>
        </div>
        <div className="form-actions">
          <button type="submit" className="btn" disabled={!ready}>
            {entry.id ? 'Сохранить' : 'Добавить'}
          </button>
          {entry.id && (
            <button
              type="button"
              className="btn soft"
              onClick={() => entry.id && remove(entry.id)}
            >
              Удалить
            </button>
          )}
        </div>
      </form>
    </Dialog>
  );
}
