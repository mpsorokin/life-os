import { useState } from 'react';
import { Link } from 'react-router';
import { editTask } from '@/features/edit-task/index.ts';
import { fullDate, groupBy } from '@/shared/lib/index.ts';
import { Dialog } from '@/shared/ui/index.ts';
import type { Fact, Row } from '../model/facts.ts';

const SHOWN = 60;

function Entry({ row }: { row: Row }) {
  const { task } = row;
  const text = (
    <>
      <b className="row-title">{row.title}</b>
      <span className="row-note">{row.note}</span>
    </>
  );
  if (task)
    return (
      <button type="button" onClick={() => editTask(task)}>
        {text}
      </button>
    );
  return row.to ? <Link to={row.to}>{text}</Link> : <p>{text}</p>;
}

// How a number is counted and the entries behind it, day by day
export default function Records({
  fact,
  onClose,
}: {
  fact: Fact;
  onClose: () => void;
}) {
  const [all, setAll] = useState(false);
  const rows = [...fact.rows].sort((a, b) =>
    (b.day ?? '').localeCompare(a.day ?? ''),
  );
  const shown = all ? rows : rows.slice(0, SHOWN);
  return (
    <Dialog title={fact.name} onClose={onClose}>
      <div className="records">
        {fact.value !== null && <p className="records-value">{fact.value}</p>}
        <p className="muted">{fact.formula}</p>
        {rows.length === 0 && <p>No entries in this period.</p>}
        {[...groupBy(shown, ({ day }) => day)].map(([day, list]) => (
          <section key={day}>
            <h3>{day ? fullDate(day) : 'The day is not known'}</h3>
            <ul>
              {list.map((row) => (
                <li key={row.id}>
                  <Entry row={row} />
                </li>
              ))}
            </ul>
          </section>
        ))}
        {shown.length < rows.length && (
          <button type="button" className="add" onClick={() => setAll(true)}>
            Show all: {rows.length}
          </button>
        )}
      </div>
    </Dialog>
  );
}
