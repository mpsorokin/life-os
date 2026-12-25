import { expect, it } from 'vitest';
import { momentAt } from '@/shared/lib/index.ts';
import { cleanStart, examplePlanner } from './example.ts';
import { saveTask } from '../planner.ts';
import { tasksTable, workoutsTable } from './tables.ts';
import type { Task } from '../types.ts';
import { itemOf } from '../growth/sets.ts';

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
  const dips = itemOf('dips', 'Dips', [8, null, 6]);
  const press = itemOf('press', 'Bench press', [8, 5], 42.5);
  const [first, second] = press.sets;
  if (!first || !second) throw new Error('no sets');
  const items = [
    dips,
    { ...press, sets: [{ ...first, loadKg: 0 }, second] },
    {
      ...itemOf('open', 'Squats', [5]),
      sets: [{ ...first, completed: false }],
    },
  ];
  const workout = {
    id: 'w',
    date: TODAY,
    name: 'Upper body',
    done: true,
    items,
  };
  const table = workoutsTable(
    { ...planner, workouts: [workout, { ...workout, id: 'x', done: false }] },
    TODAY,
    TODAY,
  );
  // The columns of before stand where they were.
  expect(table[0]?.slice(0, 5)).toEqual([
    'Date',
    'Workout',
    'Exercise',
    'Set',
    'Reps',
  ]);
  expect(table.slice(1)).toEqual([
    [TODAY, 'Upper body', 'Dips', 1, 8, null, 'w', 'dips-0', 'dips', null],
    [TODAY, 'Upper body', 'Dips', 3, 6, null, 'w', 'dips-2', 'dips', null],
    [
      TODAY,
      'Upper body',
      'Bench press',
      1,
      8,
      0,
      'w',
      'press-0',
      'bench-press',
      null,
    ],
    [
      TODAY,
      'Upper body',
      'Bench press',
      2,
      5,
      42.5,
      'w',
      'press-1',
      'bench-press',
      null,
    ],
  ]);
});
