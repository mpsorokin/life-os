import {
  ProjectSelect,
  removeEntry,
  saveEntry,
  spanFrom,
  useEditor,
  type Planner,
  type TimeEntry,
} from '@/entities/planner/index.ts';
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
  const editor = useEditor(draft, {
    isReady: ({ date, from, to }) => Boolean(date && from && to),
    save:
      ({ from, to, ...rest }, id) =>
      (p) =>
        saveEntry(p, {
          ...rest,
          ...spanFrom(rest.date, from, to),
          note: rest.note.trim(),
          id,
        }),
    remove: (id) => (p) => removeEntry(p, id),
    removed: 'Entry deleted',
    onClose,
  });
  const { value: entry, patch } = editor;
  const invoice = planner.invoices.find(({ id }) => id === entry.invoice);

  return (
    <Dialog title={entry.id ? 'Time entry' : 'New entry'} onClose={onClose}>
      <form onSubmit={editor.submit}>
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
          <ProjectSelect
            projects={planner.projects}
            value={entry.project}
            onChange={(project) => patch({ project })}
          />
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
        <FormActions ready={editor.ready} onRemove={editor.remove} />
      </form>
    </Dialog>
  );
}
