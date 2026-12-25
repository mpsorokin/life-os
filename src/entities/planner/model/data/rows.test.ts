import { expect, it } from 'vitest';
import { removeTask, saveTask } from '../planner.ts';
import type { Planner } from '../types.ts';
import { examplePlanner } from './example.ts';
import { rowsBetween } from './rows.ts';

const PLANNER = examplePlanner('2026-12-24');

const first = PLANNER.tasks[0];
if (!first) throw new Error('The example has no tasks');

it('has nothing to write when nothing has changed', () => {
  const none = { upsert: [], remove: [], reordered: [] };
  expect(rowsBetween(PLANNER, PLANNER)).toEqual(none);
  // The same rows in new lists
  const copy = { ...PLANNER, tasks: [...PLANNER.tasks] };
  expect(rowsBetween(PLANNER, copy)).toEqual(none);
});

it('writes only the rows that have changed', () => {
  const task = { ...first, title: 'New name' };
  expect(rowsBetween(PLANNER, saveTask(PLANNER, task))).toEqual({
    upsert: [{ table: 'tasks', key: [first.id], value: task }],
    remove: [],
    reordered: [],
  });
});

it('deletes what is gone, and an undo writes it back', () => {
  const task = { ...first, id: 'own' };
  const before = saveTask(PLANNER, task);
  const after = removeTask(before, 'own');
  const key = { table: 'tasks', key: ['own'] };
  expect(rowsBetween(before, after)).toEqual({
    upsert: [],
    remove: [key],
    reordered: [],
  });
  expect(rowsBetween(after, before)).toEqual({
    upsert: [{ ...key, value: task }],
    remove: [],
    reordered: [],
  });
  // The top three of the week lets go of its task in the same change.
  expect(rowsBetween(PLANNER, removeTask(PLANNER, 'b'))).toMatchObject({
    upsert: [{ table: 'priorities', value: ['k3'] }],
    remove: [{ table: 'tasks', key: ['b'] }],
  });
});

it('keeps a mark under its day and habit', () => {
  const before: Planner = { ...PLANNER, marks: { '2026-12-24': { water: 3 } } };
  const after: Planner = {
    ...PLANNER,
    marks: { '2026-12-24': { water: 4 }, '2026-12-25': { gym: 1 } },
  };
  expect(rowsBetween(before, after).upsert).toEqual([
    { table: 'marks', key: ['2026-12-24', 'water'], value: 4 },
    { table: 'marks', key: ['2026-12-25', 'gym'], value: 1 },
  ]);
  expect(rowsBetween(after, before).remove).toEqual([
    { table: 'marks', key: ['2026-12-25', 'gym'] },
  ]);
});

it('tells when only the order has changed', () => {
  const [a, b, ...rest] = PLANNER.tasks;
  if (!a || !b) throw new Error('The example has too few tasks');
  const swapped = { ...PLANNER, tasks: [b, a, ...rest] };
  expect(rowsBetween(PLANNER, swapped)).toEqual({
    upsert: [],
    remove: [],
    reordered: ['tasks'],
  });
  // One less is not another order.
  expect(
    rowsBetween(PLANNER, { ...PLANNER, tasks: [b, ...rest] }).reordered,
  ).toEqual([]);
});
