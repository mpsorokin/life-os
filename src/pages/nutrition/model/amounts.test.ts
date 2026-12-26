import { expect, it } from 'vitest';
import {
  countedLabel,
  parseAmount,
  parseGrams,
  per100Label,
} from './amounts.ts';

it('reads an amount as exact as it was typed', () => {
  expect(parseAmount(' 12,55 ')).toBe(12.55);
  expect(parseAmount('0')).toBe(0);
  for (const text of [
    '',
    ' ',
    '-1',
    'abc',
    '1e3',
    '5,',
    '1.2.3',
    '9'.repeat(400),
  ])
    expect(parseAmount(text)).toBeNull();
  expect(parseGrams('0,5')).toBe(0.5);
  expect(parseGrams('0')).toBeNull();
  expect(parseGrams('0,0')).toBeNull();
});

it('rounds what was counted and not what was typed', () => {
  const value = { kcal: 99.6, protein: 0.125, fat: 0.1 + 0.2, carbs: 0 };
  expect(countedLabel(value)).toBe(
    '100 kcal, protein 0.1 g, fat 0.3 g, carbs 0 g',
  );
  expect(per100Label({ ...value, fat: 3 })).toBe(
    'Per 100 g: 99.6 kcal, protein 0.125 g, fat 3 g, carbs 0 g',
  );
});
