import { expect, it } from 'vitest';
import { examplePlanner } from '../data/example.ts';
import {
  lastWeighing,
  setWeight,
  weighings,
  weightGoals,
  weightLine,
  weightWeek,
} from './bodyWeight.ts';
import { currentValue } from './progress.ts';
import type { Goal } from '../types.ts';

const TODAY = '2026-12-24';
const empty = { ...examplePlanner(TODAY), weights: {}, goals: [] };
const two = setWeight(setWeight(empty, TODAY, 80), '2026-12-20', 82);

it('averages only the days that were measured', () => {
  const week = { from: '2026-12-18', to: TODAY };
  expect(weightWeek(empty, TODAY)).toEqual({
    ...week,
    count: 0,
    average: null,
  });
  expect(weightWeek(two, TODAY)).toEqual({ ...week, count: 2, average: 81 });
  // A correction replaces the value of the day, a removal leaves the others.
  const corrected = setWeight(two, '2026-12-20', 84);
  expect(weightWeek(corrected, TODAY)).toMatchObject({ count: 2, average: 82 });
  expect(setWeight(two, TODAY, null).weights).toEqual({ '2026-12-20': 82 });
});

it('the last one is by its day, not by when it was written down', () => {
  expect(lastWeighing(empty)).toBeNull();
  expect(lastWeighing(two)).toEqual({ day: TODAY, kg: 80 });
  expect(weighings(two).map(({ day }) => day)).toEqual(['2026-12-20', TODAY]);
  const range = { from: '2026-12-21', to: TODAY };
  expect(weighings(two, range)).toEqual([{ day: TODAY, kg: 80 }]);
});

it('the line knows the days before it and makes nothing up for the gaps', () => {
  const before = setWeight(empty, '2026-12-10', 78);
  const line = weightLine(setWeight(before, '2026-12-13', 80), {
    from: '2026-12-12',
    to: '2026-12-21',
  });
  expect(line.map(({ kg }) => kg ?? null)).toEqual([
    null,
    80,
    ...Array.from({ length: 8 }, () => null),
  ]);
  expect(line.map(({ average }) => average)).toEqual([
    ...[78, 79, 79, 79, 79], // the 10th counts up to the 16th
    ...[80, 80, 80],
    ...[null, null],
  ]);
});

it('goes over a leap February', () => {
  const leap = setWeight(setWeight(empty, '2028-02-29', 80), '2028-02-23', 82);
  expect(weightWeek(leap, '2028-02-29')).toMatchObject({
    from: '2028-02-23',
    count: 2,
  });
  expect(weightWeek(leap, '2028-03-01')).toMatchObject({
    from: '2028-02-24',
    count: 1,
  });
  const line = weightLine(leap, { from: '2028-02-28', to: '2028-03-01' });
  expect(line.map(({ day, kg }) => [day, kg])).toEqual([
    ['2028-02-28', undefined],
    ['2028-02-29', 80],
    ['2028-03-01', undefined],
  ]);
});

it('finds the goals that go by the weight, active ones first', () => {
  const goal = (id: string, extra: Partial<Goal> = {}): Goal => ({
    ...{ id, year: 2027, title: id, why: '', color: '#22604f', steps: [] },
    progress: {
      ...{ kind: 'value', source: 'weight', unit: '' },
      ...{ start: 84, target: 76 },
    },
    ...extra,
  });
  const active = goal('active');
  const paused = goal('paused', { paused: true });
  const completed = { date: TODAY, result: '', share: 1 };
  const others = [
    goal('steps', { progress: undefined }),
    goal('done', { completed }),
    goal('records', {
      progress: {
        ...{ kind: 'value', source: 'records', unit: '' },
        ...{ start: 1, target: 2 },
      },
    }),
  ];
  const ids = (goals: Goal[]) =>
    weightGoals({ ...empty, goals }).map(({ id }) => id);
  expect(ids(others)).toEqual([]);
  expect(ids([...others, paused])).toEqual(['paused']);
  expect(ids([paused, active, ...others])).toEqual(['active']);
  // It goes by the last measurement and not by the average.
  expect(currentValue(two, active, 'weight')).toBe(80);
});
