import { useEffect, useState } from 'react';
import {
  findTask,
  readLatest,
  type PlanChange,
  type Planner,
} from '@/entities/planner/index.ts';
import { editTask } from '@/features/edit-task/index.ts';
import { clockOf, dayAndMonth, timeLabel, toDay } from '@/shared/lib/index.ts';
import { recentActivity } from '../../model/cards.ts';
import type { CardProps } from './props.ts';

const SHOWN = 6;
const CHUNK = 50;

// Reads back until there is enough to show: some changes were undone or are
// about what is gone. An undo is newer than what it takes back, so it is read first.
async function latestFor(planner: Planner): Promise<PlanChange[]> {
  for (let count = CHUNK; ; count *= 4) {
    const changes = await readLatest(count);
    const rows = recentActivity(planner, changes, SHOWN);
    if (rows.length === SHOWN || changes.length < count) return changes;
  }
}

export default function RecentActivity({ planner, today }: CardProps) {
  // undefined: not read yet, null: the browser does not keep it
  const [changes, setChanges] = useState<PlanChange[] | null>();
  // Every change of the plan adds a record.
  useEffect(() => {
    let current = true;
    latestFor(planner).then(
      (latest) => current && setChanges(latest),
      () => current && setChanges(null),
    );
    return () => {
      current = false;
    };
  }, [planner]);
  const rows = recentActivity(planner, changes ?? [], SHOWN);
  return (
    <section className="card" aria-label="Recent activity">
      <h2>Recent activity</h2>
      {changes === null && (
        <p className="muted">This browser does not keep the history.</p>
      )}
      {changes && rows.length === 0 && (
        <p className="muted">
          Your changes will appear here. The example leaves no trace.
        </p>
      )}
      <ul className="activity">
        {rows.map(({ id, at, what, title, task }) => {
          const day = toDay(at);
          const found = task && findTask(planner, task);
          const text = (
            <>
              <b>{title}</b>
              <span>
                {what},{' '}
                {day === today ? timeLabel(clockOf(at)) : dayAndMonth(day)}
              </span>
            </>
          );
          return (
            <li key={id}>
              {found ? (
                <button type="button" onClick={() => editTask(found)}>
                  {text}
                </button>
              ) : (
                <p>{text}</p>
              )}
            </li>
          );
        })}
      </ul>
    </section>
  );
}
