import { describe, expect, it } from 'vitest';
import { cleanStart, examplePlanner } from '../data/example.ts';
import type { Ingredient, Meal, Planner } from '../types.ts';
import { BASE_MEALS, BASE_PRODUCTS } from './baseFood.ts';
import {
  archiveIngredient,
  foodOn,
  foodTotal,
  logFood,
  repeatFood,
  saveIngredient,
  setFoodGrams,
  setFoodTime,
} from './food.ts';
import {
  archiveMeal,
  changeMealLog,
  findFood,
  logMeal,
  saveMeal,
  servingOf,
} from './meals.ts';

const TODAY = '2026-12-24';
const YESTERDAY = '2026-12-23';
const product = (id: string, kcal: number): Ingredient => ({
  id,
  name: id,
  per100: { kcal, protein: 10, fat: 8, carbs: 22 },
});
const oats = product('oats', 300);
const milk = product('milk', 50);
// 200 g of oats and 400 g of milk: 800 kcal in four servings
const breakfast: Meal = {
  id: 'm',
  name: 'Breakfast',
  servings: 4,
  items: [
    { ingredientId: 'oats', grams: 200 },
    { ingredientId: 'milk', grams: 400 },
  ],
};
const planner = saveMeal(
  [oats, milk].reduce(saveIngredient, examplePlanner(TODAY)),
  breakfast,
);
const add = (to: Planner, id: string, day: string, servings: number) =>
  logMeal(to, { id, day, servings }, breakfast);
const kcalOn = (of: Planner, day: string) => foodTotal(foodOn(of, day)).kcal;

describe('a portion', () => {
  it('goes by the servings: 800 kcal in four', () => {
    expect(kcalOn(add(planner, 'x', TODAY, 0.5), TODAY)).toBe(100);
    expect(kcalOn(add(planner, 'x', TODAY, 2), TODAY)).toBe(400);
    // The mass is kept for one serving, whatever was chosen.
    expect(foodOn(add(planner, 'x', TODAY, 2), TODAY)).toMatchObject([
      {
        ...{ kind: 'meal', mealId: 'm', name: 'Breakfast', servings: 2 },
        parts: [
          { name: 'oats', grams: 50 },
          { name: 'milk', grams: 100 },
        ],
      },
    ]);
  });

  it('is not rounded by a recipe that does not divide', () => {
    const three = saveMeal(planner, { ...breakfast, servings: 3 });
    expect(kcalOn(add(three, 'x', TODAY, 3), TODAY)).toBeCloseTo(800, 9);
    expect(kcalOn(add(three, 'x', TODAY, 1.5), TODAY)).toBeCloseTo(400, 9);
  });

  it('is refused without servings, and sent twice it is one', () => {
    for (const servings of [0, -1, NaN, Infinity])
      expect(add(planner, 'x', TODAY, servings)).toBe(planner);
    const twice = add(add(planner, 'x', TODAY, 1), 'x', TODAY, 1);
    expect(foodOn(twice, TODAY)).toHaveLength(1);
  });

  it('is corrected alone', () => {
    const two = add(add(planner, 'x', TODAY, 1), 'y', TODAY, 1);
    const [log] = foodOn(two, TODAY);
    if (log?.kind !== 'meal') throw new Error('Not a meal');
    const [first] = log.parts;
    if (!first) throw new Error('No parts');
    // Without the milk and with less of the oats
    const parts = [{ ...first, grams: 20 }];
    const changed = changeMealLog(two, 'x', { servings: 0.5, parts });
    expect(foodOn(changed, TODAY).map((one) => foodTotal([one]).kcal)).toEqual([
      30, 200,
    ]);
    expect(changed.meals).toBe(two.meals);
    for (const wrong of [
      { servings: 0, parts },
      { servings: 1, parts: [] },
      { servings: 1, parts: [{ ...first, grams: 0 }] },
      { servings: 1, parts: [first, first] },
    ])
      expect(changeMealLog(two, 'x', wrong)).toBe(two);
    // The mass of a product means nothing to a meal.
    expect(setFoodGrams(two, 'x', 5).foodLogs).toEqual(two.foodLogs);
  });

  it('is repeated as it was eaten, while the recipe gives what it is now', () => {
    const before = add(planner, 'x', YESTERDAY, 1);
    const [log] = foodOn(before, YESTERDAY);
    if (log?.kind !== 'meal') throw new Error('Not a meal');
    const eaten = changeMealLog(before, 'x', {
      servings: 1,
      parts: log.parts.slice(0, 1),
    });
    const changed = saveIngredient(
      saveMeal(eaten, { ...breakfast, name: 'New', servings: 2 }),
      product('oats', 600),
    );
    const again = repeatFood(changed, 'x', { id: 'y', day: TODAY });
    expect(foodOn(again, TODAY)).toEqual([
      { ...foodOn(changed, YESTERDAY)[0], id: 'y', day: TODAY },
    ]);
    expect(kcalOn(again, TODAY)).toBe(150);
    expect(kcalOn(again, YESTERDAY)).toBe(150);
    expect(kcalOn(add(changed, 'z', TODAY, 1), TODAY)).toBe(700);
    expect(repeatFood(changed, 'gone', { id: 'y', day: TODAY })).toBe(changed);
  });

  it('keeps its time, and a repeated one gets a time of its own', () => {
    const at = { id: 'x', day: YESTERDAY, time: '08:15' };
    const meal = logMeal(planner, { ...at, servings: 1 }, breakfast);
    const both = logFood(meal, { ...at, id: 'p', grams: 5 }, oats);
    const timesOf = (of: Planner) => of.foodLogs.map(({ time }) => time);
    expect(timesOf(both)).toEqual(['08:15', '08:15']);
    expect(timesOf(setFoodTime(both, 'x', '09:00'))).toEqual([
      ...['09:00', '08:15'],
    ]);
    expect(timesOf(setFoodTime(both, 'x', undefined))[0]).toBeUndefined();
    const again = repeatFood(both, 'x', { id: 'y', day: TODAY });
    expect(timesOf(again).at(-1)).toBeUndefined();
  });

  it('of a product is repeated too', () => {
    const one = logFood(planner, { id: 'x', day: YESTERDAY, grams: 50 }, oats);
    const again = repeatFood(one, 'x', { id: 'y', day: TODAY });
    expect(kcalOn(again, TODAY)).toBe(150);
  });
});

describe('a recipe', () => {
  it('needs a name of its own, servings and a mass of each product', () => {
    const other = { ...breakfast, id: 'other' };
    expect(saveMeal(planner, other)).toBe(planner);
    expect(saveMeal(planner, { ...other, name: ' ' })).toBe(planner);
    const lunch = { ...other, name: ' Big   lunch ' };
    expect(saveMeal(planner, lunch).meals.at(-1)?.name).toBe('Big lunch');
    expect(saveMeal(planner, { ...lunch, servings: 0 })).toBe(planner);
    expect(saveMeal(planner, { ...lunch, items: [] })).toBe(planner);
    const item = { ingredientId: 'oats', grams: 5 };
    expect(saveMeal(planner, { ...lunch, items: [item, item] })).toBe(planner);
    expect(
      saveMeal(planner, { ...lunch, items: [{ ...item, grams: 0 }] }),
    ).toBe(planner);
  });

  it('is found by its name, the last ones first, unless archived', () => {
    const lunch = { ...breakfast, id: 'l', name: 'A lunch' };
    const used = add(saveMeal(planner, lunch), 'x', TODAY, 1);
    const idsOf = (query?: string) => {
      const { recent, others } = findFood(used, query);
      return [recent, others].map((list) =>
        list
          .filter((food) =>
            food.kind === 'meal'
              ? !BASE_MEALS.includes(food.meal)
              : !BASE_PRODUCTS.includes(food.ingredient),
          )
          .map(({ id }) => id),
      );
    };
    expect(idsOf()).toEqual([
      ['meal:m'],
      ['meal:l', 'ingredient:milk', 'ingredient:oats'],
    ]);
    expect(idsOf('lunch')).toEqual([[], ['meal:l']]);
    const archived = archiveMeal(used, 'm', true);
    expect(findFood(archived).recent).toEqual([]);
    expect(kcalOn(archived, TODAY)).toBe(200);
  });

  it('counts an archived product, but not one that is not there', () => {
    const archived = archiveIngredient(planner, 'milk', true);
    expect(kcalOn(add(archived, 'x', TODAY, 1), TODAY)).toBe(200);
    const items = [{ ingredientId: 'gone', grams: 100 }];
    const lost = { ...breakfast, items };
    const without = { ...planner, meals: [lost] };
    expect(servingOf(without, lost)).toBeNull();
    expect(add(without, 'x', TODAY, 1)).toBe(without);
  });

  it('stays when the example goes', () => {
    expect(cleanStart(planner, TODAY).meals).toBe(planner.meals);
  });
});
