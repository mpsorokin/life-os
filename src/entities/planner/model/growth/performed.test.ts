import { expect, it } from 'vitest';
import { examplePlanner } from '../data/example.ts';
import { workoutsTable } from '../data/tables.ts';
import { saveExercise } from './catalogue.ts';
import {
  bestIn,
  gymTotals,
  performedSets,
  resultsOf,
  setsByExercise,
  type GymMetric,
} from './performed.ts';
import { itemOf, totalsOf } from './sets.ts';
import type { Planner, Workout } from '../types.ts';

const empty: Planner = { ...examplePlanner('2026-12-24'), workouts: [] };
const press = (
  id: string,
  date: string,
  loadKg: number | null,
  more: Partial<Workout> = {},
): Workout => ({
  id,
  date,
  name: id,
  done: true,
  items: [itemOf(`${id}-0`, 'Bench press', [8, 6], loadKg)],
  ...more,
});
const plan = (...workouts: Workout[]): Planner => ({ ...empty, workouts });
const results = (planner: Planner, metric: GymMetric = 'load') =>
  resultsOf(
    setsByExercise(performedSets(planner)).get('bench-press') ?? [],
    metric,
  );
const marks = (planner: Planner, metric?: GymMetric) =>
  results(planner, metric).map(({ workoutId, mark }) => `${workoutId} ${mark}`);

const [a, b, c] = [
  press('a', '2026-12-01', 40),
  press('b', '2026-12-08', 45),
  press('c', '2026-12-15', 45),
];

it('has one record in 40, 45 and 45 kg, whatever the order of the list', () => {
  const open = press('d', '2026-12-20', 60, { done: false });
  const expected = ['a first', 'b record', 'c repeat'];
  expect(marks(plan(a, b, c, open))).toEqual(expected);
  expect(marks(plan(open, c, a, b))).toEqual(expected);
  expect(bestIn(results(plan(a, b, c, open)))).toMatchObject({
    workoutId: 'b', // when it was reached, not when it was repeated
    value: 45,
    best: 40,
    sets: [{ setId: 'b-0-0', number: 1, reps: 8 }],
  });
});

it('counts the records anew after a correction and an import', () => {
  expect(marks(plan(press('a', '2026-12-01', 50), b, c))).toEqual([
    'a first',
    'b below',
    'c below',
  ]);
  expect(marks(plan(a, b, c, press('old', '2024-01-01', 45)))).toEqual([
    'old first',
    'a below',
    'b repeat',
    'c repeat',
  ]);
});

it('takes only the best workout of a day for a record', () => {
  const day = '2026-12-08';
  expect(
    marks(
      plan(a, press('x', day, 45), press('y', day, 50), press('z', day, 50)),
    ),
  ).toEqual(['a first', 'x below', 'y record', 'z repeat']);
  // Both are compared with the days before, not with each other.
  expect(
    results(plan(a, press('x', day, 45), press('y', day, 50))).map(
      ({ best }) => best,
    ),
  ).toEqual([null, 40, 40]);
  expect(marks(plan(press('x', day, 45), press('y', day, 50)))).toEqual([
    'x below',
    'y first',
  ]);
});

it('compares only what is known', () => {
  const unclear = press('u', '2026-12-10', 90);
  const [item] = unclear.items;
  const planner = plan(
    press('none', '2026-12-01', null),
    press('zero', '2026-12-02', 0),
    { ...unclear, items: item ? [{ ...item, loadUnclear: true }] : [] },
  );
  // Not written down is not zero, and zero is a weight.
  expect(marks(planner, 'load')).toEqual(['zero first']);
  expect(marks(planner, 'volume')).toEqual(['zero first']);
  expect(marks(planner, 'reps')).toEqual(['none first', 'zero repeat']);
  const range = { from: '2026-12-01', to: '2026-12-31' };
  expect(gymTotals(planner, range)).toMatchObject({
    sets: 6,
    weighed: 2,
    volumeKg: 0,
  });
  expect(
    gymTotals(planner, { from: '2026-12-01', to: '2026-12-01' }).volumeKg,
  ).toBeNull();
});

it('chooses the heavier of equal sets and adds up the volume', () => {
  const planner = plan(
    press('a', '2026-12-01', 0, {
      items: [
        {
          ...itemOf('i', 'Bench press', [8, 8, 5]),
          sets: [40, 42.5, 50].map((loadKg, i) => ({
            id: `s${i}`,
            reps: i < 2 ? 8 : 5,
            loadKg,
            completed: true,
          })),
        },
      ],
    }),
  );
  const [best] = results(planner, 'reps');
  expect(best).toMatchObject({ value: 8, sets: [{ setId: 's1' }] });
  expect(results(planner, 'load')[0]).toMatchObject({ value: 50 });
  expect(results(planner, 'volume')[0]).toMatchObject({ value: 910 });
});

it('includes both ends of a period and agrees with the journal and the table', () => {
  const two = press('two', '2026-12-08', 42.5);
  const planner = plan(
    a,
    b,
    two,
    c,
    press('d', '2026-12-08', 60, { done: false }),
  );
  const range = { from: '2026-12-01', to: '2026-12-08' };
  const totals = gymTotals(planner, range);
  expect(totals).toMatchObject({ days: 2, workouts: 3, sets: 6 });
  expect(totals.volumeKg).toBe(
    [a, b, two].reduce((sum, w) => sum + totalsOf(w).volumeKg, 0),
  );
  const [head = [], ...rows] = workoutsTable(planner, range.from, range.to);
  expect(rows.map((row) => row[head.indexOf('Set ID')])).toEqual(
    performedSets(planner, range).map(({ setId }) => setId),
  );
  const [reps, load] = [head.indexOf('Reps'), head.indexOf('Load (kg)')];
  expect(
    rows.reduce((sum, row) => sum + Number(row[reps]) * Number(row[load]), 0),
  ).toBe(totals.volumeKg);
});

it('takes the group from the catalogue of today', () => {
  const planner = plan(a);
  expect(performedSets(planner)[0]?.muscle).toBe('chest');
  const changed = saveExercise(planner, {
    id: 'bench-press',
    name: 'Bench press',
    aliases: [],
    muscle: null,
    measure: 'reps',
  });
  expect(performedSets(changed)[0]?.muscle).toBeNull();
});
