import { expect, it } from 'vitest';
import { itemOf } from '@/entities/planner/index.ts';
import { parseReps, setsLabel, totalsLabel } from './labels.ts';

const press = itemOf('press', 'Bench press', [8, null, 6], 42.5);
const pullUps = itemOf('pull-ups', 'Pull-ups', [10]);
const workout = {
  id: 'w',
  date: '2026-12-24',
  name: 'Workout',
  done: true,
  items: [press, pullUps],
};

it('names the sets that were done', () => {
  expect(setsLabel(press, 'kg')).toBe('8 × 42.5 kg, 6 × 42.5 kg');
  expect(setsLabel(press, 'lb', ' / ')).toBe('8 × 93.7 lb / 6 × 93.7 lb');
  expect(setsLabel(pullUps, 'kg')).toBe('10');
});

it('adds up weights and other reps apart', () => {
  expect(totalsLabel(workout, 'kg')).toBe(
    'Volume 595 kg in 2 sets. 10 reps without a weight.',
  );
  expect(totalsLabel({ ...workout, items: [pullUps] }, 'kg')).toBe(
    '10 reps without a weight.',
  );
  expect(totalsLabel({ ...workout, items: [] }, 'kg')).toBe('');
});

it('takes whole reps only', () => {
  expect(parseReps(' 12 ')).toBe(12);
  for (const text of ['', '0', '8.5', '8,5', '-3', '1000', 'ten'])
    expect(parseReps(text)).toBeNull();
});
