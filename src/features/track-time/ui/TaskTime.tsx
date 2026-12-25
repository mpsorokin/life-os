import { useState } from 'react';
import {
  entriesOf,
  entryMinutes,
  lengthLabel,
  sumMinutes,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import {
  clockOf,
  shortDate,
  timeLabel,
  toDay,
  useNow,
} from '@/shared/lib/index.ts';
import { TimerButton } from './TimerButton.tsx';
import './taskTime.css';

const SHOWN = 4;

// Time spent on a task: when exactly and how much in total
export function TaskTime({ task }: { task: Task }) {
  const planner = usePlanner(toDay(useNow()));
  const [all, setAll] = useState(false);
  const entries = entriesOf(planner, task.id);
  return (
    <section className="task-time" aria-label="Tracked time">
      <div>
        <h3>Tracked time</h3>
        <span>
          {entries.length > 0
            ? lengthLabel(sumMinutes(entries))
            : 'nothing yet'}
        </span>
        <TimerButton planner={planner} task={task} />
      </div>
      <ul>
        {(all ? entries : entries.slice(0, SHOWN)).map((entry) => (
          <li key={entry.id}>
            <span>
              {shortDate(entry.date)}, {timeLabel(clockOf(entry.start))}–
              {entry.end !== null && timeLabel(clockOf(entry.end))}
            </span>
            <b>
              {entry.end === null
                ? 'running'
                : lengthLabel(entryMinutes(entry))}
            </b>
          </li>
        ))}
      </ul>
      {!all && entries.length > SHOWN && (
        <button type="button" className="add" onClick={() => setAll(true)}>
          Show {entries.length - SHOWN} more
        </button>
      )}
    </section>
  );
}
