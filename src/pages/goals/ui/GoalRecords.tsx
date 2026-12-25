import { useState, type SubmitEvent } from 'react';
import {
  addRecord,
  changePlanner,
  changeWithUndo,
  progressOf,
  removeRecord,
  type Goal,
} from '@/entities/planner/index.ts';
import { dayAndMonth, isDay, uid } from '@/shared/lib/index.ts';
import { Icon } from '@/shared/ui/index.ts';
import { plain } from '../model/labels.ts';

const SHOWN = 6;

const parse = (text: string) => {
  const value = Number(text.trim().replace(',', '.'));
  return text.trim() !== '' && Number.isFinite(value) ? value : null;
};

// Numbers written down by hand, for the goals that are counted by them
export default function GoalRecords(props: { goal: Goal; today: string }) {
  const { goal, today } = props;
  const [text, setText] = useState('');
  const [date, setDate] = useState(today);
  const [all, setAll] = useState(false);
  const progress = progressOf(goal);
  const isValue = progress.kind === 'value' && progress.source === 'records';
  if (progress.kind !== 'numeric' && !isValue) return null;

  const value = parse(text);
  const records = [...(goal.records ?? [])]
    .reverse()
    .sort((a, b) => b.date.localeCompare(a.date));
  const add = (event: SubmitEvent) => {
    event.preventDefault();
    if (value === null || !isDay(date)) return;
    changePlanner((p) => addRecord(p, goal.id, { id: uid(), date, value }));
    setText('');
  };
  const label = isValue ? 'Value now' : 'How many more';

  return (
    <section className="card goal-records form" aria-label="Records">
      <h2>{isValue ? 'Measurements' : 'Records'}</h2>
      <form onSubmit={add}>
        <label>
          {[label, progress.unit].filter(Boolean).join(', ')}
          <input
            inputMode="decimal"
            value={text}
            onChange={(event) => setText(event.target.value)}
          />
        </label>
        <label>
          Date
          <input
            type="date"
            value={date}
            max={today}
            onChange={(event) => setDate(event.target.value)}
          />
        </label>
        <button
          type="submit"
          className="btn"
          disabled={value === null || !isDay(date)}
        >
          Write down
        </button>
      </form>
      <ul className="goal-rows">
        {records.slice(0, all ? undefined : SHOWN).map((record) => (
          <li key={record.id}>
            <b>{[plain(record.value), progress.unit].join(' ').trim()}</b>
            <span>{dayAndMonth(record.date)}</span>
            <button
              type="button"
              className="icon-button"
              aria-label={`Delete the record: ${plain(record.value)}, ${dayAndMonth(record.date)}`}
              onClick={() =>
                changeWithUndo(
                  (p) => removeRecord(p, goal.id, record.id),
                  'Record deleted',
                )
              }
            >
              <Icon name="x" />
            </button>
          </li>
        ))}
      </ul>
      {!all && records.length > SHOWN && (
        <button type="button" className="add" onClick={() => setAll(true)}>
          Show all: {records.length}
        </button>
      )}
    </section>
  );
}
