// One day in detail: every task it had, when it was done and how long it took
import { findTask, type Planner, type Task } from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import { fits, ofTask, type Filter } from './areas.ts';
import { tasksIn } from './tasks.ts';
import { timeReport } from './time.ts';

export interface DayTask {
  task: Task;
  planned: boolean; // it stood in the plan of this day
  doneAt?: number; // only if the history knows it
  spent: number; // minutes of this day alone
  focus: number; // minutes of its focus sessions, not added to `spent`
}

export interface DayReport {
  tasks: DayTask[]; // done ones by the moment they were done, then the open ones
  total: number; // all the time spent on the day
  loose: number; // the part of it that belongs to no task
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
  const spend = (id: string | undefined, minutes: number) => {
    const task = id === undefined ? undefined : findTask(planner, id);
    if (task) add(task).spent += minutes;
    else loose += minutes;
  };
  for (const { entry, minutes } of time.pieces) spend(entry.task, minutes);
  for (const { workout, state } of time.workouts)
    if (state === 'counted') spend(workout.taskId, workout.minutes ?? 0);
  for (const { session } of time.focus) {
    const task = session.task && findTask(planner, session.task);
    if (task) add(task).focus += session.minutes;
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
  };
}
