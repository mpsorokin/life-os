// Tasks and day totals. All functions are pure: planner in, new planner out.
import {
  addDays,
  clockOf,
  daysBetween,
  indexBy,
  isNight,
  mondayOf,
  toDay,
  upsert,
} from '@/shared/lib/index.ts';
import { setGoalStep } from './growth/goals.ts';
import { habitShare, habitsOn, isPlanned } from './growth/habits.ts';
import { isProved } from './growth/results.ts';
import { byHand } from './tasks/done.ts';
import {
  findTask,
  occurrencesDue,
  occurrencesOn,
  skipOccurrence,
} from './tasks/repeats.ts';
import { setStep } from './growth/skills.ts';
import type { Deadline, Direction, Habit, Planner, Task } from './types.ts';

const TERRACOTTA = '#b8432b';
const OCHRE = '#a8701a';
const PERIWINKLE = `var(--periwinkle, ${OCHRE})`;

// A direction has the same colour in tasks, on the day line and in the tree.
export const DIRECTIONS: Record<Direction, { name: string; color: string }> = {
  alg: { name: 'Algorithms', color: 'var(--accent)' },
  front: { name: 'Frontend', color: PERIWINKLE },
  python: { name: 'Python', color: '#3f7fb5' },
  gym: { name: 'Gym', color: '#22604f' },
  life: { name: 'Personal', color: 'var(--life)' },
};

// Colours to pick from for habits, goals and projects
export const COLORS = [
  ['Terracotta', TERRACOTTA],
  ['Ochre', OCHRE],
  ['Green', '#22604f'],
  ['Blue', '#3f7fb5'],
  ['Lilac', '#75628f'],
  ['Purple', '#6b45b8'],
  ['Pink', '#b0527a'],
] as const;

// The picker and the charts share the same colours. Keep the saved swatch
// as the key so that switching themes never changes the habit or its backup.
const nightHabits = new Map<string, { name: string; color: string }>([
  [TERRACOTTA, { name: 'Mint', color: `var(--habit-mint, ${TERRACOTTA})` }],
  [OCHRE, { name: 'Periwinkle', color: PERIWINKLE }],
]);

export const habitColor = (value: string) =>
  nightHabits.get(value.toLowerCase())?.color ?? value;

export const NIGHT_HABIT_COLORS = COLORS.map(([name, value]) => {
  const swatch = nightHabits.get(value);
  return [value, swatch?.name ?? name, swatch?.color ?? value] as const;
});

// The next colour for a new item, so that neighbours differ
export const nextColor = (count: number): string =>
  COLORS[count % COLORS.length]?.[1] ?? COLORS[0][1];

export const DIRECTION_IDS = Object.keys(DIRECTIONS) as Direction[];

/* Tasks */

// Those after midnight come last, and those without a time after them.
const timeKey = ({ time, night }: Task) =>
  time ? `${night ? 1 : 0} ${time}` : '2';

export const byTime = (a: Task, b: Task) =>
  timeKey(a).localeCompare(timeKey(b)) || a.title.localeCompare(b.title, 'en');

// Open tasks above done ones, each group sorted by time
const openFirst = (a: Task, b: Task) =>
  Number(a.done) - Number(b.done) || byTime(a, b);

const onDay = indexBy<Task>((task) => task.date);
const onWeek = indexBy<Task>((task) => (task.date ? null : task.week));
const dueOn = indexBy<Task>((task) => task.due?.date);

export const tasksOn = (planner: Planner, day: string) =>
  [...onDay(planner.tasks, day), ...occurrencesOn(planner, day)].sort(
    openFirst,
  );

// Tasks to do at any time during the week of the given day
export function tasksOfWeek(planner: Planner, day: string): Task[] {
  const monday = mondayOf(day);
  return [
    ...onWeek(planner.tasks, monday),
    ...occurrencesOn(planner, monday, true),
  ].sort(openFirst);
}

// Left over from past weeks
export const lateWeekTasks = (planner: Planner, today: string) =>
  planner.tasks.filter(
    (task) =>
      !task.done && !task.date && task.week && task.week < mondayOf(today),
  );

const isUnplanned = (task: Task) => !task.done && !task.date && !task.week;

// Open tasks without a day or a week. The only answer to what is in the inbox:
// a project or a deadline does not take a task out of it.
export const inboxTasks = (planner: Planner) =>
  planner.tasks.filter((task) => isUnplanned(task) && !task.someday);

// Put off without a date
export const somedayTasks = (planner: Planner) =>
  planner.tasks.filter((task) => isUnplanned(task) && task.someday);

const byDeadline = (a: Task, b: Task) =>
  (a.due?.date ?? '').localeCompare(b.due?.date ?? '') ||
  (a.due?.time ?? '99').localeCompare(b.due?.time ?? '99');

// The day of the plan that a deadline falls on. At 01:00 it may still be the
// evening before, the deadline itself keeps its real date.
const dueDay = ({ date, time }: Deadline) =>
  isNight(time) ? addDays(date, -1) : date;

// Open tasks with a deadline on this day that are planned for another time
export const deadlinesOn = (planner: Planner, day: string) =>
  [day, addDays(day, 1)]
    .flatMap((date) => [
      ...dueOn(planner.tasks, date),
      ...occurrencesDue(planner, date),
    ])
    .filter(
      (task) =>
        !task.done && task.date !== day && task.due && dueDay(task.due) === day,
    )
    .sort(byDeadline);

// Open tasks with a deadline before this day
export const missedDeadlines = (planner: Planner, day: string) =>
  planner.tasks
    .filter(
      (task) =>
        !task.done && task.date !== day && task.due && dueDay(task.due) < day,
    )
    .sort(byDeadline);

// Open tasks with a deadline up to the last day, the overdue ones first. Of the
// repeating tasks that were never touched only the days from `today` count.
export const deadlinesUntil = (planner: Planner, today: string, last: string) =>
  [
    ...planner.tasks.filter(
      (task) => !task.done && task.due && task.due.date <= last,
    ),
    ...Array.from({ length: daysBetween(today, last) + 1 }, (_, i) =>
      occurrencesDue(planner, addDays(today, i)),
    ).flat(),
  ].sort(byDeadline);

// The deadline has passed.
export function isOverdueTask({ done, due }: Task, now: Date): boolean {
  if (done || !due) return false;
  const today = toDay(now); // deadlines go by the real date
  return (
    due.date < today ||
    (due.date === today && due.time !== null && due.time < clockOf(now))
  );
}

// One main task per day: a new one takes the mark from the old one. A task that a
// workout has closed is saved here only after a change by hand.
export const saveTask = (planner: Planner, task: Task): Planner => ({
  ...planner,
  tasks: upsert(planner.tasks, byHand(task)).map((other) =>
    task.main && other.main && other.id !== task.id && other.date === task.date
      ? { ...other, main: false }
      : other,
  ),
});

export const removeTask = (planner: Planner, id: string): Planner =>
  skipOccurrence(
    {
      ...planner,
      tasks: planner.tasks.filter((task) => task.id !== id),
      priorities: Object.fromEntries(
        Object.entries(planner.priorities).map(([monday, ids]) => [
          monday,
          ids.filter((other) => other !== id),
        ]),
      ),
    },
    id,
  );

// Closing a task closes its skill or goal step, opening it opens the step again.
// A step that a workout has proved stays closed: the task was not its only reason.
export function toggleTask(planner: Planner, id: string): Planner {
  const task = findTask(planner, id);
  if (!task) return planner;
  const done = !task.done;
  let next = saveTask(planner, { ...task, done });
  const { step } = task;
  if (step && (done || !isProved(planner, step.skill, step.step)))
    next = setStep(next, step.skill, step.step, done);
  if (task.goal) next = setGoalStep(next, task.goal.goal, task.goal.step, done);
  return next;
}

/* The whole day */

// How many tasks and habits the day has and how much of them is done. A habit done in
// part counts by its share, one of any days of the week only if it was planned for this.
export function dayTotal(
  planner: Planner,
  day: string,
): { done: number; total: number } {
  const habits = habitsOn(planner, day);
  const tasks = tasksOn(planner, day);
  return {
    done:
      habits.reduce((sum, h) => sum + habitShare(planner, h, day), 0) +
      tasks.filter((task) => task.done).length,
    total: habits.length + tasks.length,
  };
}

// Share done: 0…1, or null if nothing was planned for the day
export function shareOf(planner: Planner, day: string): number | null {
  const { done, total } = dayTotal(planner, day);
  return total === 0 ? null : done / total;
}

// The same for one habit. A day that did not ask for it shows only what was done.
export function habitShareOf(
  planner: Planner,
  habit: Habit,
  day: string,
): number | null {
  const share = habitShare(planner, habit, day);
  return share > 0 || isPlanned(planner, habit, day) ? share : null;
}
