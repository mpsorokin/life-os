import { expect, it } from 'vitest';
import { pagesFor } from './searchPages.ts';

const found = (query: string) => pagesFor(query).map(({ about }) => about);

it('tells apart pages of one name by their section', () => {
  const gym = 'Lifestyle → Gym → Templates';
  const both = ['Planner → Templates', gym];
  expect(found('Templates')).toEqual(both);
  expect(found('Gym templates')).toEqual([gym]);
  expect(found('templates gym')).toEqual([gym]);
  expect(found('Gym → Templates')).toEqual([gym]);
  expect(found('Planner templates')).toEqual(['Planner → Templates']);
});

it('does not list a whole section by its name alone', () => {
  expect(found('Gym')).toEqual(['Lifestyle → Gym']);
  expect(found('Work')).toEqual(['Planner → Work']);
  expect(found('workouts')).toEqual(['Lifestyle → Gym → Templates']);
  expect(found('work board')).toEqual(['Planner → Work']);
  expect(found('planner invoices')).toEqual(['Planner → Work → Invoices']);
  expect(found('Lifestyle')).toEqual([]);
  expect(found('gym nutrition')).toEqual([]);
});
