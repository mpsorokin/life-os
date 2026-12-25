import { expect, it } from 'vitest';
import { itemOf, type FoundExercise } from '@/entities/planner/index.ts';
import { aboutExercise, setsLabel } from './model.ts';

const press = itemOf('press', 'Bench press', [8, null, 6], 42.5);
const pullUps = itemOf('pull-ups', 'Pull-ups', [10]);

it('names the sets that were done', () => {
  expect(setsLabel(press, 'kg')).toBe('8 × 42.5 kg, 6 × 42.5 kg');
  expect(setsLabel(press, 'lb', ' / ')).toBe('8 × 93.7 lb / 6 × 93.7 lb');
  expect(setsLabel(pullUps, 'kg')).toBe('10');
});

it('says what an exercise is and when it was done', () => {
  const found: FoundExercise = {
    exercise: {
      id: 'x',
      name: 'Row',
      aliases: [],
      muscle: 'back',
      equipment: 'barbell',
      measure: 'reps',
    },
    last: '2026-12-21',
    isExact: false,
  };
  expect(aboutExercise(found)).toBe('Back, barbell. Last on 21 December 2026');
  const bare = { ...found.exercise, muscle: null, equipment: undefined };
  expect(aboutExercise({ ...found, exercise: bare, last: null })).toBe(
    'Not done yet',
  );
  expect(
    aboutExercise({ ...found, exercise: { ...bare, archived: true } }),
  ).toBe('Archived. Last on 21 December 2026');
});
