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
import { Dialog, FormActions } from '@/shared/ui/index.ts';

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
  const { id } = draft;
  const remove = id
    ? () => {
        changeWithUndo((p) => removeEntry(p, id), 'Entry deleted');
        onClose();
      }
    : undefined;

  return (
    <Dialog title={entry.id ? 'Time entry' : 'New entry'} onClose={onClose}>
      <form onSubmit={submit}>
        <label>
          What you did
          <input
            autoFocus
            value={entry.note}
            onChange={(event) => patch({ note: event.target.value })}
          />
        </label>
        {invoice && (
          <p className="muted">
            Already in invoice {invoice.number}. Changes here do not affect it.
          </p>
        )}
        <label>
          Project
          <select
            value={entry.project ?? ''}
            onChange={(event) => patch({ project: event.target.value || null })}
          >
            <option value="">No project</option>
            {planner.projects.map(({ id, name }) => (
              <option key={id} value={id}>
                {name}
              </option>
            ))}
          </select>
        </label>
        <label>
          Day
          <input
            type="date"
            required
            value={entry.date}
            onChange={(event) => patch({ date: event.target.value })}
          />
        </label>
        <div className="form-pair">
          <label>
            Start
            <input
              type="time"
              required
              value={entry.from}
              onChange={(event) => patch({ from: event.target.value })}
            />
          </label>
          <label>
            End
            <input
              type="time"
              required
              value={entry.to}
              onChange={(event) => patch({ to: event.target.value })}
            />
          </label>
        </div>
        <FormActions ready={Boolean(ready)} onRemove={remove} />
      </form>
    </Dialog>
  );
}
