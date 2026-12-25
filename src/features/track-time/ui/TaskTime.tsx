import { useState } from 'react';
import {
  clockOf,
  entriesOf,
  entryMinutes,
  lengthLabel,
  sumMinutes,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import { shortDate, toDay, useNow } from '@/shared/lib/index.ts';
import { TimerButton } from './TimerButton.tsx';
import './taskTime.css';

const SHOWN = 4;

// Time spent on a task: when exactly and how much in total
export function TaskTime({ task }: { task: Task }) {
  const planner = usePlanner(toDay(useNow()));
  const [all, setAll] = useState(false);
  const entries = entriesOf(planner, task.id);
  return (
    <section className="task-time" aria-label="Учёт времени">
      <div>
        <h3>Учёт времени</h3>
        <span>
          {entries.length > 0
            ? lengthLabel(sumMinutes(entries))
            : 'ещё не засекали'}
        </span>
        <TimerButton planner={planner} task={task} />
      </div>
      <ul>
        {(all ? entries : entries.slice(0, SHOWN)).map((entry) => (
          <li key={entry.id}>
            <span>
              {shortDate(entry.date)}, {clockOf(entry.start)}–
              {entry.end !== null && clockOf(entry.end)}
            </span>
            <b>
              {entry.end === null ? 'идёт' : lengthLabel(entryMinutes(entry))}
            </b>
          </li>
        ))}
      </ul>
      {!all && entries.length > SHOWN && (
        <button type="button" className="add" onClick={() => setAll(true)}>
          Показать ещё {entries.length - SHOWN}
        </button>
      )}
    </section>
  );
}
