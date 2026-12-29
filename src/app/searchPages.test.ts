import { expect, it } from 'vitest';
import { pagesFor } from './searchPages.ts';

const found = (query: string) => pagesFor(query).map(({ about }) => about);

it('tells apart pages of one name by their section', () => {
  const both = ['Planner → Templates', 'Gym → Templates'];
  expect(found('Templates')).toEqual(both);
  expect(found('Gym templates')).toEqual(['Gym → Templates']);
  expect(found('templates gym')).toEqual(['Gym → Templates']);
  expect(found('Gym → Templates')).toEqual(['Gym → Templates']);
  expect(found('Planner templates')).toEqual(['Planner → Templates']);
});

it('does not list a whole section by its name alone', () => {
  expect(found('Gym')).toEqual([]);
  expect(found('Lifestyle')).toEqual([]);
  expect(found('gym nutrition')).toEqual([]);
});
