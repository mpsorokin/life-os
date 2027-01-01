import type { ReactNode } from 'react';
import {
  deadlinesOn,
  tasksOn,
  type Task,
  type Planner,
} from '@/entities/planner/index.ts';
import { EventItem } from '@/features/edit-task/index.ts';
import { dayRows } from '../model/dayRows.ts';
interface Props {
  planner: Planner;
  date: string;
  visible: (tasks: Task[]) => Task[];
  row: (task: Task) => ReactNode;
  empty?: ReactNode;
}
export default function DayContents({
  planner,
  date,
  visible,
  row,
  empty,
}: Props) {
  const { timed, untimed } = dayRows(
    planner,
    date,
    visible(tasksOn(planner, date)),
  );
  const due = deadlinesOn(planner, date);
  if (!timed.length && !untimed.length && !due.length) return empty ?? null;
  return (
    <>
      {timed.length > 0 && (
        <ul>
          {timed.map(({ task, event }) =>
            task ? (
              row(task)
            ) : (
              <EventItem
                key={event.id}
                planner={planner}
                event={event}
                day={date}
              />
            ),
          )}
        </ul>
      )}
      {untimed.length > 0 && (
        <>
          {timed.length > 0 && <h3>No time</h3>}
          <ul>{untimed.map(row)}</ul>
        </>
      )}
      {due.length > 0 && (
        <>
          <h3>Deadlines</h3>
          <ul>{due.map(row)}</ul>
        </>
      )}
    </>
  );
}
