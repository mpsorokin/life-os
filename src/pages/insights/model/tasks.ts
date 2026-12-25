// Tasks of a period, what was put off and what was done in time
import {
  findTask,
  isOverdueTask,
  lastingChanges,
  tasksOfWeek,
  tasksOn,
  type Plan,
  type PlanChange,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';
import {
  addDays,
  DAY,
  eachDay,
  momentAt,
  mondayOf,
  planDay,
  toMinutes,
  weekdayOf,
} from '@/shared/lib/index.ts';
import { fits, ofTask, type Belongs, type Filter } from './areas.ts';
import { daysIn, isIn, type Range } from './period.ts';

export interface PlannedTask {
  task: Task;
  day: string;
  weekly: boolean; // for the whole week
  doneAt?: number; // only if the history knows it
}

// A task for a whole week counts on the day it was done or, while it is open or
// that day is not known, at the end of the week: until then it is not late.
export function dayOfPlan(
  { date, week }: Pick<Plan, 'date' | 'week'>,
  doneAt: number | undefined,
): string | null {
  if (date) return date;
  if (!week) return null;
  const done = doneAt === undefined ? null : planDay(doneAt);
  return done && mondayOf(done) === week ? done : addDays(week, 6);
}

export function tasksIn(
  planner: Planner,
  range: Range,
  times: Map<string, number>,
  filter: Filter,
): PlannedTask[] {
  const tasks = eachDay(range).flatMap((day) =>
    tasksOn(planner, day).map((task) => ({ task, day, weekly: false })),
  );
  const weekly: typeof tasks = [];
  for (
    let monday = mondayOf(range.from);
    monday <= range.to;
    monday = addDays(monday, 7)
  )
    for (const task of tasksOfWeek(planner, monday)) {
      const at = task.done ? times.get(task.id) : undefined;
      const day = dayOfPlan({ date: null, week: monday }, at);
      if (day && isIn(range, day)) weekly.push({ task, day, weekly: true });
    }
  return [...tasks, ...weekly]
    .filter(({ task }) => fits(filter, ofTask(task)))
    .map((item) => {
      const doneAt = item.task.done ? times.get(item.task.id) : undefined;
      return doneAt === undefined ? item : { ...item, doneAt };
    });
}

// Open ones whose day, week or deadline has passed
export function overdueIn(
  planner: Planner,
  planned: PlannedTask[],
  range: Range,
  filter: Filter,
  now: Date,
): PlannedTask[] {
  const today = planDay(now);
  const late = planned.filter(({ task, day }) => !task.done && day < today);
  const known = new Set(late.map(({ task }) => task.id));
  return [
    ...late,
    ...planner.tasks.flatMap((task) =>
      task.due &&
      isIn(range, task.due.date) &&
      !known.has(task.id) &&
      isOverdueTask(task, now) &&
      fits(filter, ofTask(task))
        ? [{ task, day: task.due.date, weekly: false }]
        : [],
    ),
  ];
}

/* From the history of changes */

// What a task was called and belonged to, even if it is deleted
export interface Named extends Belongs {
  title: string;
  task?: Task;
}

export function namesOf(planner: Planner, changes: PlanChange[]) {
  const gone = new Map<string, Named>();
  for (const { events } of changes)
    for (const event of events)
      if (event.kind === 'removed')
        gone.set(event.task, {
          title: event.title,
          dir: event.dir,
          project: event.project,
        });
  return (id: string): Named | undefined => {
    const task = findTask(planner, id);
    return task ? { title: task.title, task, ...ofTask(task) } : gone.get(id);
  };
}

export interface Move {
  id: string;
  task: string;
  day: string; // when it was moved
  named: Named;
  from: Plan;
  to: Plan;
}

const lastDay = ({ date, week }: Plan) =>
  date ?? (week ? addDays(week, 6) : null);

// Moves to a later day or week, or out of the plan. Changes that were undone and
// those that came twice are not among them.
export function movesIn(
  planner: Planner,
  changes: PlanChange[],
  range: Range,
  filter: Filter,
): Move[] {
  const nameOf = namesOf(planner, changes);
  return lastingChanges(changes).flatMap(({ id, day, events }) =>
    isIn(range, day)
      ? events.flatMap((event, i): Move[] => {
          if (event.kind !== 'planned') return [];
          const { from, to, task } = event;
          const was = lastDay(from);
          const now = lastDay(to);
          const named = nameOf(task);
          return was &&
            (now === null || now > was) &&
            named &&
            fits(filter, named)
            ? [{ id: `${id}-${i}`, task, day, named, from, to }]
            : [];
        })
      : [],
  );
}

export interface Kept {
  task: Task;
  day: string;
  doneAt: number;
  inTime: boolean;
}

// Tasks with a deadline by the moment they were done
export const deadlinesIn = (
  planner: Planner,
  times: Map<string, number>,
  range: Range,
  filter: Filter,
): Kept[] =>
  planner.tasks.flatMap((task) => {
    const doneAt = task.done ? times.get(task.id) : undefined;
    if (!task.due || doneAt === undefined || !fits(filter, ofTask(task)))
      return [];
    const day = planDay(doneAt);
    const { date, time } = task.due;
    const latest = momentAt(date, time ? toMinutes(time) + 1 : DAY);
    return isIn(range, day)
      ? [{ task, day, doneAt, inTime: doneAt < latest }]
      : [];
  });

export interface WeekdayShare {
  weekday: number; // 1 = Monday
  done: number;
  total: number;
}

const FEWEST_DAYS = 14;
const FEWEST_TASKS = 10;
const FEWEST_ON_A_DAY = 3;

// The share done by the day of the week, null while there is too little to tell
export function weekdaysOf(
  planned: PlannedTask[],
  range: Range,
): { days: WeekdayShare[]; best: WeekdayShare[] } | null {
  const dated = planned.filter(({ weekly }) => !weekly);
  if (daysIn(range) < FEWEST_DAYS || dated.length < FEWEST_TASKS) return null;
  const days = [1, 2, 3, 4, 5, 6, 7].map((weekday) => {
    const own = dated.filter(({ day }) => weekdayOf(day) === weekday);
    return {
      weekday,
      done: own.filter(({ task }) => task.done).length,
      total: own.length,
    };
  });
  const counted = days.filter(({ total }) => total >= FEWEST_ON_A_DAY);
  const most = Math.max(...counted.map(({ done, total }) => done / total));
  const best =
    counted.length < 2 || most === 0
      ? []
      : counted.filter(({ done, total }) => done / total === most);
  return { days, best };
}
