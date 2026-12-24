import { expect, it } from 'vitest';
import { plural } from './plural.ts';

it('склоняет по числу', () => {
  const word = (n: number) => plural(n, 'дело', 'дела', 'дел');
  expect([1, 2, 5, 11, 12, 21, 22, 111].map(word)).toEqual([
    'дело',
    'дела',
    'дел',
    'дел',
    'дел',
    'дело',
    'дела',
    'дел',
  ]);
});
