import { expect, it } from 'vitest';
import { formatPortion, parseAmount, parsePortion } from './amounts.ts';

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
  expect(parsePortion('0,5')).toBe(0.5);
  expect(parsePortion('0')).toBeNull();
  expect(parsePortion('0,0')).toBeNull();
});

it('shows an endless mass shorter, but never as a zero', () => {
  expect(formatPortion(100 / 3)).toBe('33.33');
  expect(formatPortion(150)).toBe('150');
  expect(formatPortion(0.001)).toBe('0.001');
});
