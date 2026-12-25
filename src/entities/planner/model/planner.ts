// Tasks, habits and day totals. All functions are pure: planner in, new planner out.
import {
  addDays,
  clockOf,
  daysBetween,
  indexBy,
  isNight,
  mondayOf,
  toDay,
  upsert,
  weekdayOf,
} from '@/shared/lib/index.ts';
import { setGoalStep } from './growth/goals.ts';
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

// A direction has the same colour in tasks, on the day line and in the tree.
export const DIRECTIONS: Record<Direction, { name: string; color: string }> = {
  alg: { name: 'Algorithms', color: 'var(--accent)' },
  front: { name: 'Frontend', color: '#a8701a' },
  gym: { name: 'Gym', color: '#22604f' },
  life: { name: 'Personal', color: 'var(--life)' },
};

// Colours to pick from for habits, goals and projects
export const COLORS = [
  ['Terracotta', '#b8432b'],
  ['Ochre', '#a8701a'],
  ['Green', '#22604f'],
  ['Blue', '#3f7fb5'],
  ['Lilac', '#75628f'],
  ['Purple', '#6b45b8'],
  ['Pink', '#b0527a'],
] as const;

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

/* Habits */

export const isPlanned = (habit: Habit, day: string) =>
  habit.since <= day && habit.days.includes(weekdayOf(day));

export const habitsOn = (planner: Planner, day: string) =>
  planner.habits.filter((habit) => isPlanned(habit, day));

export const markOf = (planner: Planner, habit: Habit, day: string) =>
  planner.marks[day]?.[habit.id] ?? 0;

export const isHabitDone = (planner: Planner, habit: Habit, day: string) =>
  markOf(planner, habit, day) >= habit.target;

export const habitShare = (planner: Planner, habit: Habit, day: string) =>
  Math.min(markOf(planner, habit, day) / habit.target, 1);

export const setMark = (
  planner: Planner,
  habit: Habit,
  day: string,
  value: number,
): Planner => ({
  ...planner,
  // Marked a day before the habit began: count the habit from that day.
  habits:
    day < habit.since
      ? planner.habits.map((h) =>
          h.id === habit.id ? { ...h, since: day } : h,
        )
      : planner.habits,
  marks: {
    ...planner.marks,
    [day]: { ...planner.marks[day], [habit.id]: Math.max(0, value) },
  },
});

export const saveHabit = (planner: Planner, habit: Habit): Planner => ({
  ...planner,
  habits: upsert(planner.habits, habit),
});

export const removeHabit = (planner: Planner, id: string): Planner => ({
  ...planner,
  habits: planner.habits.filter((habit) => habit.id !== id),
});

/* The whole day */

// How many tasks and habits the day has and how much of them is done. A habit
// done in part counts by its share. `only` counts a single habit.
export function dayTotal(
  planner: Planner,
  day: string,
  only?: string,
): { done: number; total: number } {
  const habits = habitsOn(planner, day).filter((h) => !only || h.id === only);
  const tasks = only ? [] : tasksOn(planner, day);
  return {
    done:
      habits.reduce((sum, h) => sum + habitShare(planner, h, day), 0) +
      tasks.filter((task) => task.done).length,
    total: habits.length + tasks.length,
  };
}

// Share done: 0…1, or null if nothing was planned for the day
export function shareOf(
  planner: Planner,
  day: string,
  only?: string,
): number | null {
  const { done, total } = dayTotal(planner, day, only);
  return total === 0 ? null : done / total;
}
