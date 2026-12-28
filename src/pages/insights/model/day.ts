// One day in detail: every task it had, when it was done and how long it took
import { findTask, type Planner, type Task } from '@/entities/planner/index.ts';
import { planDay, type Span } from '@/shared/lib/index.ts';
import { fits, ofTask, type Filter } from './areas.ts';
import { tasksIn } from './tasks.ts';
import { timeReport } from './time.ts';

export interface DayTask {
  task: Task;
  planned: boolean; // it stood in the plan of this day
  doneAt?: number; // only if the history knows it
  spent: number; // minutes of this day alone
  focus: number; // minutes of its focus sessions, not added to `spent`
  // The same by the clock, in milliseconds. The hours of a workout and of an older
  // focus session are not known.
  pieces: Span[];
  sessions: Span[];
}

export interface DayReport {
  tasks: DayTask[]; // done ones by the moment they were done, then the open ones
  total: number; // all the time spent on the day
  loose: number; // the part of it that belongs to no task
  loosePieces: Span[];
}

// What was planned for the day, what was done on it and what it took time from. A
// task of another day is here too if it was done or worked on.
export function dayReport(
  planner: Planner,
  day: string,
  times: Map<string, number>,
  filter: Filter,
): DayReport {
  const range = { from: day, to: day };
  const time = timeReport(planner, range, filter);
  const tasks = new Map<string, DayTask>();
  const add = (task: Task, planned = false): DayTask => {
    const known = tasks.get(task.id);
    if (known) return known;
    const doneAt = task.done ? times.get(task.id) : undefined;
    const item: DayTask = {
      task,
      planned,
      spent: 0,
      focus: 0,
      pieces: [],
      sessions: [],
      ...(doneAt !== undefined && { doneAt }),
    };
    tasks.set(task.id, item);
    return item;
  };

  for (const { task } of tasksIn(planner, range, times, filter))
    add(task, true);
  for (const [id, at] of times) {
    if (planDay(at) !== day) continue;
    const task = findTask(planner, id);
    if (task?.done && fits(filter, ofTask(task))) add(task);
  }

  let loose = 0;
  const loosePieces: Span[] = [];
  const spend = (id: string | undefined, minutes: number, piece?: Span) => {
    const task = id === undefined ? undefined : findTask(planner, id);
    const item = task && add(task);
    if (item) item.spent += minutes;
    else loose += minutes;
    if (piece) (item?.pieces ?? loosePieces).push(piece);
  };
  for (const { entry, minutes, start, end } of time.pieces)
    spend(entry.task, minutes, { start, end });
  for (const { workout, state } of time.workouts)
    if (state === 'counted') spend(workout.taskId, workout.minutes ?? 0);
  for (const { session } of time.focus) {
    const task = session.task && findTask(planner, session.task);
    if (!task) continue;
    const item = add(task);
    item.focus += session.minutes;
    const { start, end } = session;
    if (start !== undefined && end !== undefined)
      item.sessions.push({ start, end });
  }

  const rank = ({ task, doneAt }: DayTask) =>
    doneAt ?? (task.done ? Number.MAX_SAFE_INTEGER : Infinity);
  return {
    // Two open tasks have the same rank, and Infinity − Infinity is not a number.
    tasks: [...tasks.values()].sort((a, b) =>
      rank(a) === rank(b) ? 0 : rank(a) - rank(b),
    ),
    total: time.total,
    loose,
    loosePieces,
  };
}
