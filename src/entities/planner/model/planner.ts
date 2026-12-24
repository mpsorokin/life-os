// Дела, привычки и подсчёт дня. Все функции чистые: берут планер, возвращают новый.
import { weekdayOf } from '@/shared/lib/index.ts';
import { setStep } from './skills.ts';
import type { Direction, Habit, Planner, Task } from './types.ts';

// Цвет направления одинаков в делах, на линии дня и в дереве.
export const DIRECTIONS: Record<Direction, { name: string; color: string }> = {
  alg: { name: 'Алгоритмы', color: 'var(--accent)' },
  front: { name: 'Фронтенд', color: '#a8701a' },
  gym: { name: 'Зал', color: '#22604f' },
  life: { name: 'Личное', color: '#75628f' },
};

export const DIRECTION_IDS = Object.keys(DIRECTIONS) as Direction[];

// Новый список: запись с тем же id заменяется, новая встаёт в конец
export const upsert = <T extends { id: string }>(list: T[], item: T): T[] =>
  list.some((x) => x.id === item.id)
    ? list.map((x) => (x.id === item.id ? item : x))
    : [...list, item];

/* Дела */

export const byTime = (a: Task, b: Task) =>
  (a.time ?? '99').localeCompare(b.time ?? '99') ||
  a.title.localeCompare(b.title, 'ru');

// Невыполненное выше выполненного, внутри — по времени
export const tasksOn = (planner: Planner, day: string) =>
  planner.tasks
    .filter((task) => task.date === day)
    .sort((a, b) => Number(a.done) - Number(b.done) || byTime(a, b));

// Главное дело на день одно: новое снимает отметку со старого.
export const saveTask = (planner: Planner, task: Task): Planner => ({
  ...planner,
  tasks: upsert(planner.tasks, task).map((other) =>
    task.main && other.main && other.id !== task.id && other.date === task.date
      ? { ...other, main: false }
      : other,
  ),
});

export const removeTask = (planner: Planner, id: string): Planner => ({
  ...planner,
  tasks: planner.tasks.filter((task) => task.id !== id),
});

// Закрыли дело — закрылся шаг навыка
export function toggleTask(planner: Planner, id: string): Planner {
  const task = planner.tasks.find((t) => t.id === id);
  if (!task) return planner;
  const done = !task.done;
  const next = saveTask(planner, { ...task, done });
  return task.step
    ? setStep(next, task.step.skill, task.step.step, done)
    : next;
}

/* Привычки */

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
  // Отметили день раньше, чем завели привычку: считаем её с этого дня.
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

/* День целиком */

// Доля сделанного: 0…1 или null, если на день ничего не было.
// `only` считает одну привычку.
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
