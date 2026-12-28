import { editTask, whenLabel } from '@/features/edit-task/index.ts';
import type { Planner } from '@/entities/planner/index.ts';
import {
  clockOf,
  fullDateShort,
  timeLabel,
  toDay,
} from '@/shared/lib/index.ts';
import { areaLook, areaOf, ofTask, type Filter } from '../model/areas.ts';
import { dayReport, type DayTask } from '../model/day.ts';
import { minutesLabel } from '../model/facts.ts';

interface Props {
  planner: Planner;
  day: string;
  times: Map<string, number>;
  filter: Filter;
}

const minutesOr = (minutes: number, none = '–') =>
  minutes > 0 ? minutesLabel(minutes) : none;

function DoneCell({ task, doneAt }: DayTask) {
  if (!task.done) return <td>Open</td>;
  if (doneAt === undefined)
    return (
      <td>
        Done<small>time not known</small>
      </td>
    );
  return (
    <td>
      {timeLabel(clockOf(doneAt))}
      <small>{fullDateShort(toDay(doneAt))}</small>
    </td>
  );
}

// The tasks of one day, with the moment each was done and the time it took. It is
// also the page to print.
export default function DayTasks({ planner, day, times, filter }: Props) {
  const { tasks, total, loose } = dayReport(planner, day, times, filter);
  const done = tasks.filter(({ task }) => task.done).length;
  const estimate = tasks.reduce(
    (sum, { task }) => sum + (task.minutes ?? 0),
    0,
  );
  const isUntimed = tasks.some(({ task, spent }) => task.done && spent === 0);
  const placeOf = ({ task, planned }: DayTask) =>
    [
      areaLook(planner, areaOf(planner, ofTask(task))).name,
      planned
        ? task.time && timeLabel(task.time)
        : `planned: ${whenLabel(task)}`,
    ]
      .filter(Boolean)
      .join(', ');

  return (
    <section className="card day-tasks" aria-label="Tasks in detail">
      <h2>Tasks in detail</h2>
      {tasks.length === 0 ? (
        <p className="muted">No tasks on this day.</p>
      ) : (
        <div
          className="data-table"
          role="region"
          aria-label="Tasks in detail, table"
          tabIndex={0}
        >
          <table className="plan-table">
            <thead>
              <tr>
                <th scope="col">Task</th>
                <th scope="col">Done at</th>
                <th scope="col">Estimate</th>
                <th scope="col">Spent</th>
              </tr>
            </thead>
            <tbody>
              {tasks.map((item) => (
                <tr key={item.task.id}>
                  <th scope="row">
                    <button type="button" onClick={() => editTask(item.task)}>
                      <span>{item.task.title}</span>
                      <small>{placeOf(item)}</small>
                    </button>
                  </th>
                  <DoneCell {...item} />
                  <td>{minutesOr(item.task.minutes ?? 0)}</td>
                  <td>
                    {minutesOr(item.spent)}
                    {item.focus > 0 && (
                      <small>{minutesLabel(item.focus)} of focus</small>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
            <tfoot>
              <tr>
                <th scope="row">Total</th>
                <td>
                  {done} of {tasks.length}
                </td>
                <td>{minutesOr(estimate)}</td>
                <td>{minutesOr(total - loose)}</td>
              </tr>
            </tfoot>
          </table>
        </div>
      )}
      {loose > 0 && (
        <p className="muted">
          Time without a task, not in the table: {minutesLabel(loose)}.
        </p>
      )}
      {isUntimed && (
        <p className="muted" data-noprint="">
          A mark alone does not say how long a task took. Start its timer, or
          add the time by hand in Work, Time.
        </p>
      )}
    </section>
  );
}
