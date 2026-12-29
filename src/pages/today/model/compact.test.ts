import { expect, it } from 'vitest';
import { newCard } from '@/entities/account/index.ts';
import type { Task } from '@/entities/planner/index.ts';
import { foldTasks, isSummaryBeside, tasksInSight } from './compact.ts';

const day = '2026-12-29';
const now = new Date(`${day}T12:00`);
const task = (id: string, more?: Partial<Task>): Task => ({
  ...{ id, title: id, date: day, time: null, dir: 'life', done: false },
  ...more,
});
const ids = (tasks: Task[]) => tasks.map(({ id }) => id);

it('folds nothing of three tasks, done ones too', () => {
  const tasks = [task('a'), task('b'), task('c', { done: true })];
  expect(foldTasks(tasks, now)).toBe(tasks);
  expect(foldTasks([], now)).toEqual([]);
});

it('shows three open tasks and everything that is overdue', () => {
  const late = { due: { date: '2026-12-28', time: null } };
  const tasks = [
    ...['a', 'b', 'c', 'd'].map((id) => task(id)),
    task('late', late),
    task('done', { ...late, done: true }),
  ];
  expect(ids(foldTasks(tasks, now))).toEqual(['a', 'b', 'c', 'late']);
});

it('puts the summary next to the tasks only where there is room for it', () => {
  const [tasks, habits] = [newCard('tasks'), newCard('habits')];
  expect(isSummaryBeside([tasks, habits], true)).toBe(true);
  expect(isSummaryBeside([tasks, habits], false)).toBe(false);
  expect(isSummaryBeside([habits, tasks], true)).toBe(false);
  expect(isSummaryBeside([{ ...tasks, size: 'L' }], true)).toBe(false);
  expect(isSummaryBeside([], true)).toBe(false);
});

it('leaves the next task in the header while the tasks are further down', () => {
  const [tasks, habits] = [newCard('tasks'), newCard('habits')];
  expect(ids(tasksInSight([tasks, habits], [task('a')], now))).toEqual(['a']);
  expect(tasksInSight([habits, tasks], [task('a')], now)).toEqual([]);
});
