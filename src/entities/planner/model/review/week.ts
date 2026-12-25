// What a week came to: its plan, habits, focus, workouts and steps of goals.
import {
  addDays,
  mondayOf,
  planDay,
  weekdayOf,
  weekOf,
} from '@/shared/lib/index.ts';
import {
  doneTimes,
  lastingChanges,
  type Plan,
  type PlanChange,
} from '../data/history.ts';
import { focusOn } from '../growth/focus.ts';
import { workoutsInWeek } from '../growth/gym.ts';
import { habitShare, habitsOn, tasksOfWeek, tasksOn } from '../planner.ts';
import { findTask } from '../tasks/repeats.ts';
import type { Planner, ReviewTask, Task, WeekResult } from '../types.ts';

// null: this browser does not keep the history
type History = PlanChange[] | null;

// Monday of the week to look back at: on Sunday the one that ends, on any other
// day the last one that is over.
export const reviewWeek = (today: string) =>
  weekdayOf(today) === 7 ? mondayOf(today) : addDays(mondayOf(today), -7);

// Tasks for the whole week and for its days. A deadline alone does not count.
export const tasksInWeek = (planner: Planner, monday: string): Task[] => [
  ...tasksOfWeek(planner, monday),
  ...weekOf(monday).flatMap((day) => tasksOn(planner, day)),
];

const weekOfPlan = ({ date, week }: Plan) => (date ? mondayOf(date) : week);

// Tasks that left the week once it had begun. Before that it was still planning.
function movedOut(changes: PlanChange[], monday: string): Set<string> {
  const ids = new Set<string>();
  for (const { day, events } of lastingChanges(changes)) {
    if (day < monday) continue;
    for (const event of events) {
      if (event.kind !== 'planned') continue;
      if (weekOfPlan(event.to) === monday) ids.delete(event.task);
      else if (weekOfPlan(event.from) === monday) ids.add(event.task);
    }
  }
  return ids;
}

// The plan of the week with what was moved out of it: otherwise putting a task
// off would make the week look better. What was deleted does not count.
export function weekPlan(
  planner: Planner,
  changes: History,
  monday: string,
): ReviewTask[] {
  const here = tasksInWeek(planner, monday);
  const known = new Set(here.map(({ id }) => id));
  const times = doneTimes(changes ?? []);
  const sunday = addDays(monday, 6);
  return [
    ...here.map(({ id, title, date, done }) => ({ id, title, date, done })),
    ...[...movedOut(changes ?? [], monday)].flatMap((id): ReviewTask[] => {
      const task = findTask(planner, id);
      if (!task || known.has(id)) return [];
      const at = times.get(id);
      const done = task.done && at !== undefined && planDay(at) <= sunday;
      return [{ id, title: task.title, date: null, done, moved: true }];
    }),
  ];
}

// “owner/step” of the steps done in the week: those of goals and of the skills
// that goals need. The steps do not know their day, only the history does.
export function goalStepsIn(
  planner: Planner,
  changes: History,
  monday: string,
): string[] {
  const skills = new Set(planner.goals.flatMap((goal) => goal.skills ?? []));
  const days = new Map<string, string>();
  for (const { day, events } of lastingChanges(changes ?? []))
    for (const event of events) {
      if (event.kind !== 'step') continue;
      if (event.of === 'skill' && !skills.has(event.owner)) continue;
      const key = `${event.owner}/${event.step}`;
      if (event.done) days.set(key, day);
      else days.delete(key);
    }
  const week = weekOf(monday);
  return [...days].flatMap(([key, day]) => (week.includes(day) ? key : []));
}

// `today` is the last day whose habits count: those ahead are not missed yet.
export function weekResult(
  planner: Planner,
  changes: History,
  monday: string,
  today: string,
): WeekResult {
  const tasks = weekPlan(planner, changes, monday);
  const days = weekOf(monday);
  const habits = days
    .filter((day) => day <= today)
    .flatMap((day) =>
      habitsOn(planner, day).map((habit) => habitShare(planner, habit, day)),
    );
  const since = (changes ?? [])
    .map(({ day }) => day)
    .reduce<string | null>((a, b) => (a !== null && a < b ? a : b), null);
  const isKnown = since !== null && since <= addDays(monday, 6);
  return {
    tasks: {
      done: tasks.filter(({ done }) => done).length,
      total: tasks.length,
    },
    habits: {
      done: habits.reduce((sum, share) => sum + share, 0),
      total: habits.length,
    },
    focus: days.reduce((sum, day) => sum + focusOn(planner, day), 0),
    workouts: {
      done: workoutsInWeek(planner, monday),
      total: planner.workoutGoal,
    },
    steps: isKnown ? goalStepsIn(planner, changes, monday).length : null,
    ...((since === null || since > monday) && { partial: true }),
  };
}

// Nothing was planned and nothing was done
export const isEmptyWeek = ({ tasks, habits, focus, workouts }: WeekResult) =>
  tasks.total === 0 && habits.total === 0 && focus === 0 && workouts.done === 0;
