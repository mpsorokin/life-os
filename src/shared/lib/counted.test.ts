import { expect, it } from 'vitest';
import { counted } from './counted.ts';

it('picks the form for a number', () => {
  expect([0, 1, 2, 21].map((n) => counted(n, 'task'))).toEqual([
    '0 tasks',
    '1 task',
    '2 tasks',
    '21 tasks',
  ]);
  expect(counted(2, 'entry', 'entries')).toBe('2 entries');
});
