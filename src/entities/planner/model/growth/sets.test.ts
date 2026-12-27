import { describe, expect, it } from 'vitest';
import { examplePlanner } from '../data/example.ts';
import { applyRows, isNothing, rowsBetween } from '../data/rows.ts';
import {
  canFinish,
  copyLastTime,
  editSet,
  emptySet,
  fillFromLast,
  heavierLoads,
  isAhead,
  itemOf,
  markFilled,
  openSets,
  parseReps,
  totalsOf,
  withLoads,
} from './sets.ts';
import { bestSet } from './results.ts';
import type { Workout, WorkoutItem, WorkoutSet } from '../types.ts';

const set = (reps: number | null, loadKg: number | null, completed = true) => ({
  id: `${reps}-${loadKg}`,
  reps,
  loadKg,
  completed,
});
const item = (exercise: string, ...sets: WorkoutSet[]): WorkoutItem => ({
  id: exercise,
  exerciseId: exercise,
  exercise,
  sets,
});
const workout = (...items: WorkoutItem[]): Workout => ({
  id: 'own-w',
  date: '2026-12-24',
  name: 'Workout',
  done: false,
  items,
});

it('adds up only the sets that were done', () => {
  const press = item('Bench press', set(8, 42.5), set(6, 45));
  const pullUps = item('Pull-ups', set(10, null));
  expect(totalsOf(workout(press))).toEqual({
    volumeKg: 610,
    weighed: 2,
    otherReps: 0,
    unclear: 0,
  });
  const totals = { volumeKg: 610, weighed: 2, otherReps: 10, unclear: 0 };
  expect(totalsOf(workout(press, pullUps))).toEqual(totals);
  const open = item('Dips', set(8, 100, false), set(9, null, false));
  expect(totalsOf(workout(press, pullUps, open))).toEqual(totals);
  // Zero is a known weight
  expect(totalsOf(workout(item('Dips', set(8, 0))))).toEqual({
    volumeKg: 0,
    weighed: 1,
    otherReps: 0,
    unclear: 0,
  });
});

it('copies last time only into empty sets and marks nothing', () => {
  const previous = item('Bench press', set(8, 40), set(7, 45), set(6, 45));
  const typed = { ...emptySet('two'), reps: 12 };
  expect(
    copyLastTime([emptySet('one'), typed], previous, ['x', 'y', 'z']),
  ).toEqual([
    { id: 'one', reps: 8, loadKg: 40, completed: false },
    typed,
    { id: 'z', reps: 6, loadKg: 45, completed: false },
  ]);
  // A set more than last time stays empty.
  expect(
    copyLastTime([emptySet('one'), emptySet('two')], item('Dips', set(8, 5)), [
      'x',
    ])[1],
  ).toEqual(emptySet('two'));
  const unclear = { ...previous, loadUnclear: true };
  expect(copyLastTime([emptySet('one')], unclear, ['x', 'y', 'z'])[0]).toEqual({
    id: 'one',
    reps: 8,
    loadKg: null,
    completed: false,
  });
});

it('fills one set with last time, and only while it is empty', () => {
  const previous = item('Bench press', set(8, 40), set(7, 45));
  const second = emptySet('two');
  const filled = { id: 'two', reps: 7, loadKg: 45, completed: false };
  expect(fillFromLast(second, previous, 1)).toEqual(filled);
  const typed = { ...second, loadKg: 50 };
  expect(fillFromLast(typed, previous, 1)).toBe(typed);
  expect(fillFromLast(second, previous, 2)).toBe(second);
  expect(fillFromLast(second, undefined, 0)).toBe(second);
});

it('compares nothing with weights that are not clear', () => {
  const press = item('Bench press', set(8, 42.5));
  const pullUps = {
    ...item('Pull-ups', set(12, 57), set(5, null)),
    loadUnclear: true,
  };
  expect(totalsOf(workout(press, pullUps))).toEqual({
    volumeKg: 340,
    weighed: 1,
    otherReps: 5,
    unclear: 1,
  });
  expect(bestSet(pullUps)).toBe(0);
  expect(isAhead(set(20, 80), pullUps)).toBe(false);
  expect(isAhead(set(20, 80), { ...pullUps, loadUnclear: false })).toBe(true);
});

it('does not keep a mark without reps', () => {
  const done = set(8, 42.5);
  expect(editSet(done, { reps: null }).completed).toBe(false);
  expect(editSet(done, { reps: 9 })).toEqual({ ...done, reps: 9 });
  expect(editSet(done, { loadKg: null }).completed).toBe(true);
  expect(editSet(emptySet('s'), { completed: true }).completed).toBe(false);
});

it('tells filled sets from empty ones before finishing', () => {
  const mixed = workout(
    item('Dips', set(8, null), set(7, null, false), emptySet('s')),
  );
  const { filled, empty } = openSets(mixed);
  expect(filled.map(({ number }) => number)).toEqual([2]);
  expect(empty.map(({ number }) => number)).toEqual([3]);
  expect(openSets(markFilled(mixed)).filled).toEqual([]);
  expect(canFinish(mixed)).toBe(true);
  expect(canFinish(workout(item('Dips', set(8, null, false))))).toBe(true);
  expect(canFinish(workout(item('Dips', set(null, 40, false))))).toBe(false);
});

it('is ahead with more reps or with more weight', () => {
  const previous = item('Bench press', set(8, 42.5), set(20, 20));
  expect(isAhead(set(9, 42.5), previous)).toBe(true);
  expect(isAhead(set(6, 45), previous)).toBe(true);
  expect(isAhead(set(8, 42.5), previous)).toBe(false);
  expect(isAhead(set(15, 20), previous)).toBe(false);
  expect(isAhead(set(5, null), itemOf('p', 'Pull-ups', [4, 5]))).toBe(false);
  expect(isAhead(set(6, null), itemOf('p', 'Pull-ups', [4, 5]))).toBe(true);
});

it('travels between tabs inside its workout', () => {
  const before = {
    ...examplePlanner('2026-12-24'),
    workouts: [workout(item('Dips', set(8, 5), set(7, null)))],
  };
  const after = {
    ...before,
    workouts: [workout(item('Dips', set(8, 7.5)))],
  };
  const changes = rowsBetween(before, after);
  const next = applyRows(before, changes);
  expect(next.workouts).toEqual(after.workouts);
  expect(isNothing(rowsBetween(next, applyRows(next, changes)))).toBe(true);
});

it('takes whole reps only', () => {
  expect(parseReps(' 12 ')).toBe(12);
  for (const text of ['', '0', '8.5', '8,5', '-3', '1000', 'ten'])
    expect(parseReps(text)).toBeNull();
});

describe('a little more than last time', () => {
  const target = (reps: number | null, loadKg: number | null = null) => ({
    ...{ id: 's', reps: null, loadKg: null, completed: false },
    target: { reps, loadKg },
  });
  const plan = [target(8), target(8)];
  const last = (reps: number[], loadKg: number | null = 60) =>
    itemOf('i', 'Bench press', reps, loadKg);

  it('is offered when every target was reached', () => {
    expect(heavierLoads(plan, last([8, 9]), 2.5)).toEqual([62.5, 62.5]);
    // One more set last time changes nothing.
    expect(heavierLoads(plan, last([8, 8, 3]), 2.5)).toEqual([62.5, 62.5]);
  });

  it('is not offered too early', () => {
    for (const previous of [
      undefined,
      last([8, 7]),
      last([8]),
      last([8, 8], null),
      last([8, 8], 0),
      { ...last([8, 8]), loadUnclear: true },
    ])
      expect(heavierLoads(plan, previous, 2.5)).toBeNull();
    expect(heavierLoads([target(null)], last([8]), 2.5)).toBeNull();
    expect(heavierLoads([emptySet('s')], last([8]), 2.5)).toBeNull();
    expect(heavierLoads([], last([8]), 2.5)).toBeNull();
    // Lighter than the template says
    expect(heavierLoads([target(8, 65)], last([8]), 2.5)).toBeNull();
  });

  it('fills only what is empty', () => {
    const typed = { ...target(8), loadKg: 50 };
    expect(
      withLoads([typed, target(8)], [62.5, 65]).map(({ loadKg }) => loadKg),
    ).toEqual([50, 65]);
  });
});
