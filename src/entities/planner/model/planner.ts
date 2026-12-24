// Подсчёты и правки. Все функции чистые: берут планер и возвращают новый.
import { weekOf, weekdayOf } from '@/shared/lib/index.ts';
import { TREES } from './skills.ts';
import type { Direction, Habit, Planner, Skill, Task } from './types.ts';

// Цвет направления одинаков в делах, на линии дня и в дереве.
export const DIRECTIONS: Record<Direction, { name: string; color: string }> = {
  alg: { name: 'Алгоритмы', color: 'var(--accent)' },
  front: { name: 'Фронтенд', color: '#a8701a' },
  gym: { name: 'Зал', color: '#22604f' },
  life: { name: 'Личное', color: '#75628f' },
};

const TREE_DIRECTION: Record<string, Direction> = {
  algorithms: 'alg',
  frontend: 'front',
  strength: 'gym',
};

const SKILLS = new Map(
  TREES.flatMap((tree) =>
    tree.skills.map((skill) => [
      skill.id,
      { ...skill, dir: TREE_DIRECTION[tree.id] ?? 'life' },
    ]),
  ),
);

export type SkillInfo = Skill & { dir: Direction };

// Название без мягких переносов — для подписей и списков
export const skillName = (id: string) =>
  SKILLS.get(id)?.name.replaceAll('\u00AD', '') ?? '';

const byTime = (a: Task, b: Task) =>
  (a.time ?? '99').localeCompare(b.time ?? '99') ||
  a.title.localeCompare(b.title, 'ru');

// Невыполненное выше выполненного, внутри — по времени
export const tasksOn = (planner: Planner, day: string) =>
  planner.tasks
    .filter((task) => task.date === day)
    .sort((a, b) => Number(a.done) - Number(b.done) || byTime(a, b));

export const habitsOn = (planner: Planner, day: string) =>
  planner.habits.filter(
    (habit) => habit.since <= day && habit.days.includes(weekdayOf(day)),
  );

export const markOf = (planner: Planner, habit: Habit, day: string) =>
  planner.marks[day]?.[habit.id] ?? 0;

export const isHabitDone = (planner: Planner, habit: Habit, day: string) =>
  markOf(planner, habit, day) >= habit.target;

// Доля сделанного за день: 0…1 или null, если на день ничего не было
export function shareOf(planner: Planner, day: string): number | null {
  const habits = habitsOn(planner, day);
  const tasks = tasksOn(planner, day);
  const total = habits.length + tasks.length;
  if (total === 0) return null;
  const done =
    habits.reduce(
      (sum, h) => sum + Math.min(markOf(planner, h, day) / h.target, 1),
      0,
    ) + tasks.filter((task) => task.done).length;
  return done / total;
}

export const workoutsInWeek = (planner: Planner, day: string) =>
  weekOf(day).filter((d) =>
    planner.workouts.some((w) => w.done && w.date === d),
  ).length;

const stepsOf = (planner: Planner, skill: Skill) =>
  skill.steps.map((_, i) => planner.steps[skill.id]?.[i] ?? false);

const isLearned = (planner: Planner, id: string) => {
  const skill = SKILLS.get(id);
  return skill !== undefined && stepsOf(planner, skill).every(Boolean);
};

const isLocked = (planner: Planner, skill: Skill) =>
  !stepsOf(planner, skill).some(Boolean) &&
  !skill.requires.every((id) => isLearned(planner, id));

export const startedSkills = (planner: Planner): string[] =>
  [...SKILLS.values()]
    .filter((s) => s.dir !== 'gym')
    .filter((s) => {
      const steps = stepsOf(planner, s);
      return steps.some(Boolean) && !steps.every(Boolean);
    })
    .map((s) => skillName(s.id));

function withStep(planner: Planner, task: Task, done: boolean): Planner {
  const skill = task.step && SKILLS.get(task.step.skill);
  if (!skill) return planner;
  const steps = stepsOf(planner, skill).map((was, i) =>
    i === task.step?.index ? done : was,
  );
  return { ...planner, steps: { ...planner.steps, [skill.id]: steps } };
}

export interface Unlock {
  skill: SkillInfo;
  opens: string[];
}

// Какие навыки будут выучены и что они откроют, если закрыть все дела дня
export function unlocksOn(planner: Planner, day: string): Unlock[] {
  const open = tasksOn(planner, day).filter((t) => t.step && !t.done);
  const after = open.reduce((p, task) => withStep(p, task, true), planner);
  const ids = new Set(open.flatMap((t) => (t.step ? [t.step.skill] : [])));
  return [...ids].flatMap((id) => {
    const skill = SKILLS.get(id);
    if (!skill || !isLearned(after, id)) return [];
    const opens = [...SKILLS.values()]
      .filter((s) => s.requires.includes(id))
      .filter((s) => isLocked(planner, s) && !isLocked(after, s))
      .map((s) => skillName(s.id));
    return [{ skill, opens }];
  });
}

// Закрыли дело — закрылся шаг навыка
export function toggleTask(planner: Planner, id: string): Planner {
  const task = planner.tasks.find((t) => t.id === id);
  if (!task) return planner;
  const done = !task.done;
  return withStep(
    {
      ...planner,
      tasks: planner.tasks.map((t) => (t.id === id ? { ...t, done } : t)),
    },
    task,
    done,
  );
}

export const setMark = (
  planner: Planner,
  habit: Habit,
  day: string,
  value: number,
): Planner => ({
  ...planner,
  marks: {
    ...planner.marks,
    [day]: { ...planner.marks[day], [habit.id]: Math.max(0, value) },
  },
});

export const isEmpty = (planner: Planner) =>
  planner.tasks.length === 0 && planner.habits.length === 0;
