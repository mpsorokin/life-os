import { expect, it } from 'vitest';
import {
  dailyNeeds,
  leftToTargets,
  parseAge,
  parseHeight,
  type Body,
} from './foodNeeds.ts';
import { NO_TARGETS } from './foodTargets.ts';

it('counts a day by the formula', () => {
  const man: Body = {
    ...{ age: 30, height: 180, kg: 80 },
    ...{ sex: 'male', activity: 'moderate' },
  };
  // At rest 10 × 80 + 6.25 × 180 − 5 × 30 + 5 = 1780, times 1.55
  expect(dailyNeeds(man)).toEqual({
    ...{ kcal: 2759, protein: 192, fat: 64, carbs: 354 },
  });
  expect(dailyNeeds({ ...man, sex: 'female', activity: 'none' }).kcal).toBe(
    Math.round(1614 * 1.2),
  );
  // Protein and fat alone may come to more than all of it.
  expect(
    dailyNeeds({ ...man, kg: 250, age: 100, height: 100, activity: 'none' })
      .carbs,
  ).toBe(0);
});

it('takes an adult in whole years and centimetres', () => {
  expect([17, 18, 100, 101].map((n) => parseAge(String(n)))).toEqual([
    ...[null, 18, 100, null],
  ]);
  expect(parseHeight(' 180 ')).toBe(180);
  expect(parseHeight('1.80')).toBeNull();
});

it('says what is left, but not what is reached or has no target', () => {
  const total = { kcal: 1500, protein: 120, fat: 59.97, carbs: 100 };
  const targets = { kcal: 2000, protein: 100, fat: 60, carbs: null };
  expect(leftToTargets(targets, total)).toEqual({
    ...{ kcal: 500, protein: null, fat: null, carbs: null },
  });
  expect(leftToTargets(NO_TARGETS, total)).toEqual(NO_TARGETS);
});
