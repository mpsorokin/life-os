import { expect, it } from 'vitest';
import { momentAt } from '@/shared/lib/index.ts';
import { cleanStart, examplePlanner } from './example.ts';
import { saveTask } from '../planner.ts';
import { tasksTable, workoutsTable } from './tables.ts';
import type { Task } from '../types.ts';

const TODAY = '2026-12-24';
const task: Task = {
  id: 'one',
  title: 'One',
  date: TODAY,
  time: '10:00',
  dir: 'life',
  done: true,
  due: { date: '2026-12-28', time: '18:00' },
};
const planner = [
  task,
  { ...task, id: 'old', title: 'Old', time: null, due: undefined },
  { ...task, id: 'week', date: null, time: null, week: '2026-12-21' },
  { ...task, id: 'far', date: '2027-02-01' },
  { ...task, id: 'inbox', date: null, time: null },
].reduce(saveTask, cleanStart(examplePlanner(TODAY), TODAY));

it('lists the tasks of the days and of the weeks', () => {
  const doneAt = new Map([['one', momentAt(TODAY, 11 * 60 + 5)]]);
  const [head, ...rows] = tasksTable(planner, TODAY, '2026-12-31', doneAt);
  expect(head).toHaveLength(10);
  expect(rows.map(([id]) => id)).toEqual(['week', 'one', 'old']);
  expect(rows[1]).toEqual([
    'one',
    'One',
    TODAY,
    null,
    '10:00',
    '2026-12-28 18:00',
    null,
    'Done',
    60,
    '2026-12-24 11:05',
  ]);
  // Nobody knows when it was done.
  expect(rows[2]?.at(-1)).toBeNull();
});

it('lists every set that was done', () => {
  const workout = {
    id: 'w',
    date: TODAY,
    name: 'Upper body',
    done: true,
    items: [{ exercise: 'Dips', sets: [8, null, 6] }],
  };
  const table = workoutsTable(
    { ...planner, workouts: [workout, { ...workout, id: 'x', done: false }] },
    TODAY,
    TODAY,
  );
  expect(table.slice(1)).toEqual([
    [TODAY, 'Upper body', 'Dips', 1, 8],
    [TODAY, 'Upper body', 'Dips', 3, 6],
  ]);
});
