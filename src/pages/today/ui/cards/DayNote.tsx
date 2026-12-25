import { useEffect, useRef, useState } from 'react';
import {
  changePlanner,
  MAX_NOTE,
  PLANNER_KEY,
  setNote,
} from '@/entities/planner/index.ts';
import { quickAdd } from '@/features/edit-task/index.ts';
import { shortDate, unsavedStore, useStoredValue } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import type { CardProps } from './props.ts';

const PAUSE_MS = 600;

// The text is stored after a pause in typing, and at once when the field is left,
// the day changes or the page is closed.
function NoteField({ day, saved }: { day: string; saved: string }) {
  const [typed, setTyped] = useState<string | null>(null); // not stored yet
  const [selected, setSelected] = useState('');
  const field = useRef<HTMLTextAreaElement>(null);
  const waiting = useRef<string | null>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const unsaved = useStoredValue(unsavedStore).includes(PLANNER_KEY);

  const store = () => {
    clearTimeout(timer.current);
    const text = waiting.current;
    waiting.current = null;
    if (text === null) return;
    changePlanner((planner) => setNote(planner, day, text));
    setTyped(null);
  };
  const latest = useRef(store);
  useEffect(() => {
    latest.current = store;
  });
  useEffect(() => {
    const flush = () => latest.current();
    window.addEventListener('pagehide', flush);
    document.addEventListener('visibilitychange', flush);
    return () => {
      window.removeEventListener('pagehide', flush);
      document.removeEventListener('visibilitychange', flush);
      flush();
    };
  }, []);

  const text = typed ?? saved;
  return (
    <>
      <textarea
        ref={field}
        aria-label={`Note for ${shortDate(day)}`}
        placeholder="A thought, a phone number, how it went"
        rows={4}
        maxLength={MAX_NOTE}
        value={text}
        onChange={({ target: { value } }) => {
          setTyped(value);
          waiting.current = value;
          clearTimeout(timer.current);
          timer.current = setTimeout(() => latest.current(), PAUSE_MS);
        }}
        onBlur={store}
        onSelect={({ currentTarget: el }) =>
          setSelected(el.value.slice(el.selectionStart, el.selectionEnd).trim())
        }
      />
      <p className="note-state" data-unsaved={unsaved || undefined}>
        {unsaved
          ? 'Not stored: the note is only in this tab. Copy it before you close the tab.'
          : typed !== null
            ? 'Storing…'
            : text && 'Stored on this device'}
      </p>
      <button
        type="button"
        className="add"
        disabled={!selected}
        // The field keeps its selection.
        onMouseDown={(event) => event.preventDefault()}
        onClick={() => {
          store();
          quickAdd(selected, () => field.current?.focus());
        }}
      >
        <Icon name="plus" />
        {selected
          ? 'Make a task from the selection'
          : 'Select some text to make a task'}
      </button>
    </>
  );
}

export default function DayNote({ planner, day }: CardProps) {
  return (
    <section
      id={`note-${day}`}
      tabIndex={-1}
      className="card day-note"
      aria-label="Quick notes"
    >
      <div className="card-top">
        <h2>Note</h2>
        <span>{shortDate(day)}</span>
      </div>
      <NoteField key={day} day={day} saved={planner.notes[day] ?? ''} />
    </section>
  );
}
