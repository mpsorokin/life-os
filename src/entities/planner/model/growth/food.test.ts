import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import type { Ingredient, Planner } from '../types.ts';
import { BASE_PRODUCTS } from './baseFood.ts';
import {
  archiveIngredient,
  findIngredients,
  foodOn,
  foodTotal,
  logFood,
  nutrientsIn,
  portionsTotal,
  removeFood,
  saveIngredient,
  setFoodGrams,
} from './food.ts';

const TODAY = '2026-12-24';
const YESTERDAY = '2026-12-23';
const empty = examplePlanner(TODAY);
const product = (id: string, name: string, kcal = 200): Ingredient => ({
  id,
  name,
  per100: { kcal, protein: 10, fat: 8, carbs: 22 },
});
const bar = product('bar', 'Bar');
const milk = product('milk', 'Oat milk');
const both = saveIngredient(saveIngredient(empty, bar), milk);
const add = (
  planner: Planner,
  id: string,
  day: string,
  grams: number,
  of = bar,
) => logFood(planner, { id, day, grams }, of);
const totalOn = (planner: Planner, day: string) =>
  foodTotal(foodOn(planner, day));
// Without those that come with the app
const names = (list: Ingredient[]) =>
  list.filter((one) => !BASE_PRODUCTS.includes(one)).map(({ name }) => name);

it('starts with no own products and no entries, also in the example', () => {
  expect(empty).toMatchObject({ ingredients: [], foodLogs: [] });
  expect(foodOn(empty, TODAY)).toEqual([]);
});

describe('counting', () => {
  it('goes by the mass', () => {
    expect(nutrientsIn(bar.per100, 150)).toEqual({
      ...{ kcal: 300, protein: 15, fat: 12, carbs: 33 },
    });
    expect(nutrientsIn(bar.per100, 50)).toEqual({
      ...{ kcal: 100, protein: 5, fat: 4, carbs: 11 },
    });
  });

  it('sums what is not rounded yet', () => {
    const light = { kcal: 1, protein: 0, fat: 0, carbs: 0.4 };
    const logs = Array.from({ length: 4 }, () => ({
      per100: light,
      grams: 40,
    }));
    // Rounded one by one they would be 0.
    expect(portionsTotal(logs).kcal).toBeCloseTo(1.6);
    expect(portionsTotal(logs).carbs).toBeCloseTo(0.64);
    expect(portionsTotal(logs).protein).toBe(0);
  });
});

describe('entries', () => {
  it('two equal ones count twice, one form sent twice counts once', () => {
    const twice = add(add(both, 'x', TODAY, 50), 'y', TODAY, 50);
    expect(totalOn(twice, TODAY).kcal).toBe(200);
    const again = add(add(both, 'x', TODAY, 50), 'x', TODAY, 50);
    expect(foodOn(again, TODAY)).toHaveLength(1);
  });

  it('refuses a mass that is not more than zero', () => {
    for (const grams of [0, -5, NaN, Infinity]) {
      expect(add(both, 'x', TODAY, grams)).toBe(both);
      const one = add(both, 'x', TODAY, 50);
      expect(setFoodGrams(one, 'x', grams)).toBe(one);
    }
  });

  it('keep the label they were written down with', () => {
    const before = add(both, 'x', YESTERDAY, 150);
    const changed = archiveIngredient(
      saveIngredient(before, product('bar', 'New bar', 400)),
      'bar',
      true,
    );
    expect(foodOn(changed, YESTERDAY)).toEqual(foodOn(before, YESTERDAY));
    // A corrected mass is counted by that label too.
    const halved = setFoodGrams(changed, 'x', 50);
    expect(totalOn(halved, YESTERDAY).kcal).toBe(100);
    // A new entry takes the current one, even from a form that knew the old one.
    const next = add(changed, 'y', TODAY, 100, bar);
    expect(foodOn(next, TODAY)).toMatchObject([
      { name: 'New bar', ingredientId: 'bar', per100: { kcal: 400 } },
    ]);
  });

  it('a correction and a removal touch only their day', () => {
    const two = add(add(both, 'x', YESTERDAY, 50), 'y', TODAY, 50);
    expect(totalOn(setFoodGrams(two, 'y', 100), YESTERDAY).kcal).toBe(100);
    expect(totalOn(setFoodGrams(two, 'y', 100), TODAY).kcal).toBe(200);
    expect(foodOn(removeFood(two, 'y'), TODAY)).toEqual([]);
    expect(foodOn(removeFood(two, 'y'), YESTERDAY)).toHaveLength(1);
  });

  it('are the user’s own: they stay when the example goes', () => {
    const own = add(both, 'x', TODAY, 50);
    const clean = cleanStart(own, TODAY);
    expect(clean.ingredients).toBe(own.ingredients);
    expect(clean.foodLogs).toBe(own.foodLogs);
  });
});

describe('products', () => {
  it('the last ones written down come first, each once', () => {
    const cheese = product('cheese', 'Cheese');
    const three = saveIngredient(both, cheese);
    expect(names(findIngredients(three).others)).toEqual([
      ...['Bar', 'Cheese', 'Oat milk'],
    ]);
    const used = add(
      add(add(three, 'x', TODAY, 50), 'y', YESTERDAY, 50, milk),
      ...(['z', YESTERDAY, 60, milk] as const),
    );
    expect(names(findIngredients(used).recent)).toEqual(['Oat milk', 'Bar']);
    expect(names(findIngredients(used).others)).toEqual(['Cheese']);
  });

  it('are found by words in any order, unless archived', () => {
    const { recent, others } = findIngredients(both, ' MILK  oat');
    expect([...recent, ...others]).toEqual([milk]);
    const archived = archiveIngredient(both, 'milk', true);
    expect(findIngredients(archived, 'milk').others).toEqual([]);
    const back = archiveIngredient(archived, 'milk', false);
    expect(findIngredients(back, 'milk').others).toHaveLength(1);
  });

  it('have different names, but an archived one does not hold its name', () => {
    expect(saveIngredient(both, product('other', ' bar '))).toBe(both);
    expect(saveIngredient(both, product('other', '  '))).toBe(both);
    const archived = archiveIngredient(both, 'bar', true);
    const next = saveIngredient(archived, product('other', '  Bar'));
    expect(next.ingredients.map(({ id }) => id)).toEqual([
      ...['bar', 'milk', 'other'],
    ]);
    expect(next.ingredients.at(-1)?.name).toBe('Bar');
  });
});
