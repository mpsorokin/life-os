// Made-up data from the prototype (demo() in reference/prototype/lib.js).
// Dates are relative to today, so the example is always fresh.
import { addDays, weekdayOf } from '@/shared/lib/index.ts';
import { EXAMPLE_TREES } from './exampleTrees.ts';
import { goalYear } from './goals.ts';
import type { Direction, Goal, Habit, Planner, Task } from './types.ts';

const DAYS = 80;
const EVERY_DAY = [1, 2, 3, 4, 5, 6, 7];

// A number from 0 to 1, stable per key: the example survives a reload unchanged.
function chance(key: string): number {
  let h = 2166136261;
  for (const c of key) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  h = Math.imul(h ^ (h >>> 15), 2246822507);
  h ^= h >>> 13;
  return (h >>> 0) / 4294967296;
}

function exampleHabits(since: string): Habit[] {
  const habit = (
    id: string,
    name: string,
    color: string,
    days = EVERY_DAY,
    target = 1,
    unit: string | null = null,
  ): Habit => ({ id, name, color, days, target, unit, since });
  return [
    habit('gym', 'Зал', '#22604f', [2, 4, 6]),
    habit('task', 'Решить задачу', '#b8432b', [1, 2, 3, 4, 5]),
    habit('water', 'Вода', '#3f7fb5', EVERY_DAY, 8, 'стаканов'),
    habit('read', 'Чтение 20 минут', '#a8701a'),
    habit('sleep', 'Лечь до 23:30', '#75628f'),
  ];
}

function exampleTasks(today: string): Task[] {
  const task = (
    id: string,
    offset: number | null,
    time: string | null,
    title: string,
    dir: Direction,
    extra: Partial<Task> = {},
  ): Task => ({
    id,
    title,
    date: offset === null ? null : addDays(today, offset),
    time,
    dir,
    done: false,
    ...extra,
  });
  const step = (skill: string, index: number) => ({
    step: { skill, step: `${skill}-${index}` },
  });
  const done = { done: true };
  return [
    task('a', 0, '09:00', 'Повторить замыкания и this', 'front', done),
    task('b', 0, '12:30', 'Решить 3 задачи на префиксные суммы', 'alg', {
      minutes: 90,
      ...step('arrays', 1),
      main: true,
    }),
    task(
      'c',
      0,
      '16:00',
      'Написать обобщённую функцию с ограничением',
      'front',
      step('ts', 1),
    ),
    task('d', 0, '19:00', 'Тренировка: верх тела', 'gym', {
      ...step('pullups', 1),
      minutes: 75,
    }),
    task('e', 0, null, 'Забрать посылку', 'life'),
    task('f', 1, '11:00', 'Созвон с рекрутером', 'life', { minutes: 30 }),
    task(
      'g',
      1,
      null,
      'Нарисовать дерево вызовов для Фибоначчи',
      'alg',
      step('recursion', 0),
    ),
    task('h', 2, '12:00', 'Тренировка', 'gym'),
    task(
      'i',
      3,
      null,
      'Пройти проект только с клавиатуры',
      'front',
      step('a11y', 0),
    ),
    task('j', -1, '10:00', 'Решить 5 задач на проход', 'alg', done),
    task('k', -1, null, 'Ответить на письма', 'life', done),
    task('l', -2, '19:00', 'Тренировка', 'gym', done),
    task('m', -3, null, 'Составить план на неделю', 'life', done),
    task('n', null, null, 'Обновить резюме', 'life'),
    task('o', null, null, 'Записаться к стоматологу', 'life'),
  ];
}

function exampleGoals(today: string): Goal[] {
  const goal = (
    id: string,
    title: string,
    why: string,
    color: string,
    steps: [text: string, month: number | null, done?: boolean][],
  ): Goal => ({
    id,
    year: goalYear(today),
    title,
    why,
    color,
    steps: steps.map(([text, month, done = false], i) => ({
      id: `${id}-${i}`,
      text,
      month,
      done,
    })),
  });
  return [
    goal('g1', 'Работа фронтендером', 'Делать то, что нравится', '#6b45b8', [
      ['Обновить резюме', 1, true],
      ['Пройти пять собеседований', 3],
      ['Получить предложение', 5],
    ]),
    goal('g2', 'Пробежать 10 км', 'Чувствовать себя сильным', '#22604f', [
      ['Бегать три раза в неделю', 2],
      ['Записаться на забег', 4],
      ['Забег', 6],
    ]),
    goal('g3', 'Прочитать 24 книги', 'По две в месяц', '#a8701a', [
      ['Составить список', 1, true],
      ['Дочитать шестую', 3],
      ['Дочитать двенадцатую', null],
    ]),
  ];
}

export function examplePlanner(today: string): Planner {
  const habits = exampleHabits(addDays(today, -DAYS));
  const planner: Planner = {
    example: true,
    workoutGoal: 3,
    interview: addDays(today, 21),
    tasks: exampleTasks(today),
    habits,
    marks: {},
    weights: {},
    workouts: [],
    trees: EXAMPLE_TREES,
    goals: exampleGoals(today),
    focus: [{ id: 'f1', date: today, minutes: 25 }],
  };

  for (let ago = DAYS; ago >= 0; ago--) {
    const date = addDays(today, -ago);
    const marks: Record<string, number> = {};
    for (const { id, days, target } of habits) {
      if (!days.includes(weekdayOf(date))) continue;
      if (ago === 0 && id !== 'water' && id !== 'task') continue;
      const luck = chance(id + date) + (DAYS - ago) / 400;
      if (target > 1)
        marks[id] = ago === 0 ? 3 : Math.min(target, 3 + Math.floor(luck * 8));
      else if (ago === 0 || luck > (id === 'gym' ? 0.12 : 0.38)) marks[id] = 1;
    }
    planner.marks[date] = marks;

    if (ago > 0 && ago < 45 && chance(`kg${date}`) > 0.25)
      planner.weights[date] = Number(
        (80.6 + ago * 0.045 + chance(`w${date}`) * 1.1).toFixed(1),
      );

    if (marks.gym && ago > 0 && ago < 36) {
      const up = Math.floor((36 - ago) / 9);
      planner.workouts.push({
        id: `d${ago}`,
        date,
        name: 'Верх тела',
        done: true,
        items: [
          { exercise: 'Подтягивания', sets: [5 + up, 5 + up, 4 + up] },
          { exercise: 'Брусья', sets: [8 + up, 7 + up, 6 + up] },
          { exercise: 'Отжимания', sets: [30, 26 + up, 22 + up] },
        ],
      });
    }
  }
  return planner;
}

// Example entries have short ids, the user's own entries have long ones.
const isExampleId = (id: string) => /^([a-o]|[dfg]\d+)$/.test(id);

const EXAMPLE_STEPS = new Set(
  EXAMPLE_TREES.flatMap((t) =>
    t.skills.flatMap((s) => s.steps.map((x) => x.id)),
  ),
);

// Clean start: made-up tasks, workouts and marks go away, the user's own tasks
// and workouts stay. Habits and trees stay too, as a starting point.
export const cleanStart = (planner: Planner, today: string): Planner => ({
  example: false,
  workoutGoal: planner.workoutGoal,
  interview: null,
  tasks: planner.tasks.filter((task) => !isExampleId(task.id)),
  habits: planner.habits.map((habit) => ({ ...habit, since: today })),
  marks: {},
  weights: {},
  workouts: planner.workouts.filter((w) => !isExampleId(w.id)),
  goals: planner.goals.filter((g) => !isExampleId(g.id)),
  focus: planner.focus.filter((f) => !isExampleId(f.id)),
  trees: planner.trees.map((tree) => ({
    ...tree,
    skills: tree.skills.map((skill) => ({
      ...skill,
      steps: skill.steps.map((step) =>
        EXAMPLE_STEPS.has(step.id) ? { ...step, done: false } : step,
      ),
    })),
  })),
});
