import { expect, it } from 'vitest';
import {
  countedLabel,
  gramsLabel,
  per100Label,
  servingsLabel,
  targetsLabel,
} from './foodLabels.ts';
import { NO_TARGETS } from './foodTargets.ts';

it('rounds what was counted and not what was typed', () => {
  const value = { kcal: 99.6, protein: 0.125, fat: 0.1 + 0.2, carbs: 0 };
  expect(countedLabel(value)).toBe(
    '100 kcal, protein 0.1 g, fat 0.3 g, carbs 0 g',
  );
  expect(per100Label({ ...value, fat: 3 })).toBe(
    'Per 100 g: 99.6 kcal, protein 0.125 g, fat 3 g, carbs 0 g',
  );
});

it('names portions and targets', () => {
  expect(gramsLabel(100 / 3)).toBe('33.3 g');
  expect(servingsLabel(1)).toBe('1 serving');
  expect(servingsLabel(0.5)).toBe('0.5 servings');
  expect(targetsLabel({ ...NO_TARGETS, kcal: 2000, fat: 0 })).toBe(
    '2000 kcal, fat 0 g',
  );
  expect(targetsLabel(NO_TARGETS)).toBe('No targets');
});
