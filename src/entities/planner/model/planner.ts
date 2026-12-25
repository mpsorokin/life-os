// Tasks, habits and day totals. All functions are pure: planner in, new planner out.
import { mondayOf, toDay, weekdayOf } from '@/shared/lib/index.ts';
import { setGoalStep } from './goals.ts';
import {
  findTask,
  occurrencesDue,
  occurrencesOn,
  skipOccurrence,
} from './repeats.ts';
import { setStep } from './skills.ts';
import type { Direction, Habit, Planner, Task } from './types.ts';

// A direction has the same colour in tasks, on the day line and in the tree.
export const DIRECTIONS: Record<Direction, { name: string; color: string }> = {
  alg: { name: 'Алгоритмы', color: 'var(--accent)' },
  front: { name: 'Фронтенд', color: '#a8701a' },
  gym: { name: 'Зал', color: '#22604f' },
  life: { name: 'Личное', color: 'var(--life)' },
};

// Colours to pick from for habits and goals
export const COLORS = [
  ['Терракота', '#b8432b'],
  ['Охра', '#a8701a'],
  ['Зелёный', '#22604f'],
  ['Синий', '#3f7fb5'],
  ['Сиреневый', '#75628f'],
  ['Фиолетовый', '#6b45b8'],
  ['Розовый', '#b0527a'],
] as const;

export const DIRECTION_IDS = Object.keys(DIRECTIONS) as Direction[];

// New list: an item with the same id is replaced, a new one goes last
export const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];

/* Tasks */

export const byTime = (a: Task, b: Task) =>
  (a.time ?? '99').localeCompare(b.time ?? '99') ||
  a.title.localeCompare(b.title, 'ru');

// Open tasks above done ones, each group sorted by time
const openFirst = (a: Task, b: Task) =>
  Number(a.done) - Number(b.done) || byTime(a, b);

export const tasksOn = (planner: Planner, day: string) =>
  [
    ...planner.tasks.filter((task) => task.date === day),
    ...occurrencesOn(planner, day),
  ].sort(openFirst);

// Tasks to do at any time during the week of the given day
export function tasksOfWeek(planner: Planner, day: string): Task[] {
  const monday = mondayOf(day);
  return [
    ...planner.tasks.filter((task) => !task.date && task.week === monday),
    ...occurrencesOn(planner, monday, true),
  ].sort(openFirst);
}

// Left over from past weeks
export const lateWeekTasks = (planner: Planner, today: string) =>
  planner.tasks.filter(
    (task) =>
      !task.done && !task.date && task.week && task.week < mondayOf(today),
  );

// Neither a day nor a week
export const inboxTasks = (planner: Planner) =>
  planner.tasks.filter((task) => !task.date && !task.week);

const byDeadline = (a: Task, b: Task) =>
  (a.due?.date ?? '').localeCompare(b.due?.date ?? '') ||
  (a.due?.time ?? '99').localeCompare(b.due?.time ?? '99');

// Open tasks with a deadline on this day that are planned for another time
export const deadlinesOn = (planner: Planner, day: string) =>
  [
    ...planner.tasks.filter((task) => task.due?.date === day),
    ...occurrencesDue(planner, day),
  ]
    .filter((task) => !task.done && task.date !== day)
    .sort(byDeadline);

// Open tasks with a deadline before this day
export const missedDeadlines = (planner: Planner, day: string) =>
  planner.tasks
    .filter(
      (task) =>
        !task.done && task.date !== day && task.due && task.due.date < day,
    )
    .sort(byDeadline);

// The deadline has passed.
export function isOverdueTask({ done, due }: Task, now: Date): boolean {
  if (done || !due) return false;
  const today = toDay(now);
  const clock = `${String(now.getHours()).padStart(2, '0')}:${String(now.getMinutes()).padStart(2, '0')}`;
  return (
    due.date < today ||
    (due.date === today && due.time !== null && due.time < clock)
  );
}

// One main task per day: a new one takes the mark from the old one.
export const saveTask = (planner: Planner, task: Task): Planner => ({
  ...planner,
  tasks: upsert(planner.tasks, task).map((other) =>
    task.main && other.main && other.id !== task.id && other.date === task.date
      ? { ...other, main: false }
      : other,
  ),
});

export const removeTask = (planner: Planner, id: string): Planner =>
  skipOccurrence(
    { ...planner, tasks: planner.tasks.filter((task) => task.id !== id) },
    id,
  );

// Closing a task closes its skill or goal step
export function toggleTask(planner: Planner, id: string): Planner {
  const task = findTask(planner, id);
  if (!task) return planner;
  const done = !task.done;
  let next = saveTask(planner, { ...task, done });
  if (task.step) next = setStep(next, task.step.skill, task.step.step, done);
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

// Share done: 0…1, or null if nothing was planned for the day.
// `only` counts a single habit.
export function shareOf(
  planner: Planner,
  day: string,
  only?: string,
): number | null {
  const habits = habitsOn(planner, day).filter((h) => !only || h.id === only);
  const tasks = only ? [] : tasksOn(planner, day);
  const total = habits.length + tasks.length;
  if (total === 0) return null;
  const done =
    habits.reduce((sum, h) => sum + habitShare(planner, h, day), 0) +
    tasks.filter((task) => task.done).length;
  return done / total;
}
