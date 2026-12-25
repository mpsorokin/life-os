import { expect, it } from 'vitest';
import { estimateMax, parseFewReps } from './oneRepMax.ts';

it('estimates one rep by two formulas', () => {
  expect(estimateMax(60, 5)?.epley).toBeCloseTo(70, 10);
  expect(estimateMax(60, 5)?.brzycki).toBeCloseTo(67.5, 10);
  expect(estimateMax(100, 10)?.epley).toBeCloseTo(100 * (1 + 10 / 30), 10);
  expect(estimateMax(80, 1)).toEqual({ epley: 80, brzycki: 80 });
});

it('estimates nothing from zero, parts of a rep or more than ten', () => {
  for (const [load, reps] of [
    [0, 5],
    [-20, 5],
    [Number.NaN, 5],
    [Infinity, 5],
    [null, 5],
    [60, null],
    [60, 0],
    [60, 2.5],
    [60, 11],
  ] as const)
    expect(estimateMax(load, reps)).toBeNull();
});

it('reads whole reps from 1 to 10', () => {
  expect([' 5 ', '10', '1'].map(parseFewReps)).toEqual([5, 10, 1]);
  expect(['0', '11', '2.5', '-1', '', 'x'].map(parseFewReps)).toEqual(
    Array.from({ length: 6 }, () => null),
  );
});
