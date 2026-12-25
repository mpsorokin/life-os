import { expect, it } from 'vitest';
import {
  examplePlanner,
  itemOf,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  dashboardPeriod,
  exerciseStats,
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

it('opens an old archive at its recorded dates and keeps rolling windows relative to today', () => {
  const { selected, periods } = dashboardPeriod(planner, today, null);
  expect(selected.range).toEqual({ from: '2024-12-31', to: '2025-01-04' });
  expect(periods.map((p) => p.id)).toEqual(['', '30', '90', '2025', '2024']);
  const { totals, buckets } = trainingStats(planner, selected.range);
  expect(totals).toMatchObject({
    days: 2,
    workouts: 3,
    sets: 6,
    reps: 42,
    volumeKg: 1890,
  });
  expect(buckets.reduce((sum, b) => sum + b.sets, 0)).toEqual(totals.sets);
  const recent = dashboardPeriod(planner, today, '90').selected.range;
  expect(trainingStats(planner, recent).buckets).toEqual([]);
  expect(weightStats(planner, recent).entries).toEqual([]);
  const year = dashboardPeriod(planner, today, '2025').selected.range;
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
  const range = dashboardPeriod(plan, today, null).selected.range;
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
  const { selected, hasHistory } = dashboardPeriod(empty, today, 'unknown');
  expect(hasHistory).toBe(false);
  expect(selected.range).toEqual({ from: today, to: today });
  const single = weightStats(
    { ...empty, weights: { [today]: 70 } },
    selected.range,
  );
  expect(single.first).toBe(single.last);
});
