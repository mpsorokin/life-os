import { expect, it } from 'vitest';
import {
  examplePlanner,
  itemOf,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  dashboardPeriod,
  exerciseStats,
  recordedRange,
  trainingStats,
  weightStats,
} from './dashboard.ts';

const today = '2026-12-25';
const workout = (date: string, id: string, kg: number, done = true) => ({
  date,
  id,
  name: id,
  done,
  items: [itemOf(id, 'Bench press', [8, 6, null], kg)],
});
const planner: Planner = {
  ...examplePlanner(today),
  workouts: [
    workout('2025-01-03', 'last', 45),
    workout('2024-12-31', 'first', 40),
    workout('2025-01-03', 'second', 50),
    workout(today, 'draft', 80, false),
  ],
  weights: { '2025-01-02': 75, '2025-01-04': 74.8 },
};

const at = (query: string) =>
  dashboardPeriod(new URLSearchParams(query), today);

it('shows the last 90 days unless another period is chosen', () => {
  const usual = { id: '', range: { from: '2026-09-27', to: today } };
  expect(at('')).toEqual(usual);
  expect(at('range=180').range.from).toBe('2026-06-29');
  expect(at('range=360').range.from).toBe('2025-12-31');
  expect(at('range=custom&from=2025-01-01&to=2025-02-01')).toEqual({
    id: 'custom',
    range: { from: '2025-01-01', to: '2025-02-01' },
  });
  for (const query of [
    'range=2025', // an address of an older version
    'range=custom',
    'range=custom&from=2025-02-01&to=2025-01-01',
    'range=custom&from=2025-02-30&to=2025-03-01',
    'range=custom&from=0002-01-01&to=2025-01-01',
    'range=custom&from=2026-12-01&to=2027-01-01',
  ])
    expect(at(query)).toEqual(usual);
});

it('finds the dates of an old archive and leaves them out of the last days', () => {
  const all = recordedRange(planner, today);
  if (!all) throw new Error('Nothing is recorded');
  expect(all).toEqual({ from: '2024-12-31', to: '2025-01-04' });
  const { totals, buckets } = trainingStats(planner, all);
  expect(totals).toMatchObject({
    days: 2,
    workouts: 3,
    sets: 6,
    reps: 42,
    volumeKg: 1890,
  });
  expect(buckets.reduce((sum, b) => sum + b.sets, 0)).toEqual(totals.sets);
  const recent = at('').range;
  expect(trainingStats(planner, recent).buckets).toEqual([]);
  expect(weightStats(planner, recent).entries).toEqual([]);
  const year = at('range=custom&from=2025-01-01&to=2025-12-31').range;
  expect(trainingStats(planner, year).totals.workouts).toBe(2);
  expect(weightStats(planner, year).last?.kg).toBe(74.8);
});

it('links the best and latest sets and keeps uncertain imported weights out of records', () => {
  const plan = {
    ...planner,
    workouts: [
      ...planner.workouts,
      {
        ...workout('2025-01-04', 'other', 10),
        items: [
          itemOf('one', 'Pull-ups', [7, 8]),
          { ...itemOf('two', 'Bench press', [3], 100), loadUnclear: true },
        ],
      },
    ],
  };
  const range = { from: '2024-12-31', to: '2025-01-04' };
  const [press, pulls] = exerciseStats(plan, range, 'load');
  expect(press).toMatchObject({
    sessions: 4,
    best: { workoutId: 'second', value: 50 },
    lastLogged: { loadKg: 100 },
  });
  expect(pulls).toMatchObject({ metric: 'reps', best: { value: 8 } });
  expect(trainingStats(plan, range).totals.volumeKg).toBe(1890);
  expect(exerciseStats(plan, range, 'volume')[0]?.best?.value).toBe(700);
});

it('handles a blank planner and one weigh-in without inventing a change', () => {
  const empty = { ...planner, workouts: [], weights: {} };
  expect(recordedRange(empty, today)).toBeNull();
  const single = weightStats(
    { ...empty, weights: { [today]: 70 } },
    at('').range,
  );
  expect(single.first).toBe(single.last);
});
