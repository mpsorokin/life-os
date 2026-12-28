import { expect, it } from 'vitest';
import base from './baseFood.json';
import { BASE_MEALS, BASE_PRODUCTS } from './baseFood.ts';
import { lostLinks, plannerError } from '../data/check.ts';
import { cleanStart, examplePlanner } from '../data/example.ts';
import { planText, readPlanner } from '../data/migrate.ts';
import { compareFood, readFoodFile } from '../imports/food.ts';
import {
  archiveIngredient,
  findIngredient,
  ingredientsOf,
  portionsTotal,
  saveIngredient,
} from './food.ts';
import { archiveMeal, logMeal, mealsOf, saveMeal, servingOf } from './meals.ts';
import type { Meal, Planner } from '../types.ts';

const TODAY = '2026-12-24';
const example = examplePlanner(TODAY);
const [pancakes] = BASE_MEALS;
const [eggs] = BASE_PRODUCTS;
if (!pancakes || !eggs) throw new Error('No base food');
const kcalOf = (planner: Planner, meal: Meal) =>
  portionsTotal(servingOf(planner, meal) ?? []).kcal;

// The same file as an import would take
const withoutIds = <T extends { id: string }>(list: T[]) =>
  list.map(({ id: _, ...rest }) => rest);
const file = readFoodFile(
  'food.json',
  JSON.stringify({
    products: withoutIds(base.products),
    meals: withoutIds(base.meals),
  }),
);

it('is a right file, and every meal has all of its products', () => {
  expect(file.errors).toEqual([]);
  expect(BASE_MEALS.map(({ items }) => items.length)).toEqual(
    base.meals.map(({ products }) => products.length),
  );
  const ids = [...BASE_PRODUCTS, ...BASE_MEALS].map(({ id }) => id);
  expect(new Set(ids).size).toBe(ids.length); // they name the pictures too
  expect(kcalOf(example, pancakes)).toBeCloseTo(606.8, 1);
});

it('is there in the example, in an empty plan and after reading a stored one', () => {
  const clean = cleanStart(example, TODAY);
  const read = readPlanner(JSON.parse(planText(clean)));
  for (const planner of [example, clean, read]) {
    if (!planner) throw new Error('Not read');
    expect(ingredientsOf(planner)).toHaveLength(BASE_PRODUCTS.length);
    expect(mealsOf(planner)).toHaveLength(BASE_MEALS.length);
    expect(planner).toMatchObject({ ingredients: [], meals: [] });
  }
});

it('is not added a second time by an import of the same file', () => {
  expect(compareFood(example, file)).toMatchObject({
    ...{ products: [], meals: [], lost: [] },
    ...{ knownProducts: 9, knownMeals: 2 },
  });
});

it('gives way to what was imported before the app had it', () => {
  const stored = {
    ...example,
    ingredients: [
      {
        ...{ id: 'mine', name: 'Творог' },
        per100: { kcal: 1000, protein: 0, fat: 0, carbs: 0 },
      },
    ],
  };
  expect(ingredientsOf(stored)).toHaveLength(BASE_PRODUCTS.length);
  expect(findIngredient(stored, 'cottage-cheese')?.id).toBe('mine');
  // 160 g of it in the recipe
  expect(kcalOf(stored, pancakes)).toBeCloseTo(606.8 - 130.9 + 1600, 0);
});

it('holds its names, as any other food does', () => {
  const other = { ...eggs, id: 'mine', name: ' ТВОРОГ ' };
  expect(saveIngredient(example, other)).toBe(example);
});

it('is changed and archived like the user’s own, with its links in order', () => {
  const changed = saveIngredient(example, { ...eggs, name: 'Eggs' });
  expect(changed.ingredients).toEqual([{ ...eggs, name: 'Eggs' }]);
  expect(ingredientsOf(changed)).toHaveLength(BASE_PRODUCTS.length);

  const archived = archiveMeal(
    archiveIngredient(example, eggs.id, true),
    pancakes.id,
    true,
  );
  expect(ingredientsOf(archived)).toHaveLength(BASE_PRODUCTS.length - 1);
  expect(mealsOf(archived, true)).toMatchObject([{ id: pancakes.id }]);
  const entry = { id: 'x', day: TODAY, servings: 1 };
  const logged = logMeal(
    saveMeal(archived, { ...pancakes, servings: 2 }),
    entry,
    pancakes,
  );
  expect(logged.foodLogs).toHaveLength(1);
  expect(lostLinks(logged)).toBe(lostLinks(example));
  expect(plannerError(logged)).toBeNull();
});
