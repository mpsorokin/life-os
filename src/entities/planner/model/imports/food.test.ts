import { describe, expect, it } from 'vitest';
import { plannerError } from '../data/check.ts';
import { examplePlanner } from '../data/example.ts';
import { foodTotal } from '../growth/food.ts';
import { logMeal } from '../growth/meals.ts';
import { compareFood, importFood, labelGap, readFoodFile } from './food.ts';

const TODAY = '2026-12-24';
const planner = examplePlanner(TODAY);
let made = 0;
const newId = () => `new-${++made}`;
const label = { kcal: 100, protein: 10, fat: 4, carbs: 6 };
const read = (raw: unknown) => readFoodFile('food.json', JSON.stringify(raw));
const pancakes = {
  ...{ name: 'Pancakes', servings: 2 },
  products: [
    { name: 'flour', grams: 100 },
    { name: 'Eggs', grams: 50 },
  ],
};
const file = read({
  products: [
    { name: ' Flour ', ...label, kcal: 350 },
    { name: 'Eggs', ...label },
  ],
  meals: [pancakes],
});

describe('reading', () => {
  it('takes products and recipes', () => {
    expect(file.errors).toEqual([]);
    expect(file.products.map(({ name }) => name)).toEqual(['Flour', 'Eggs']);
    expect(file.meals).toEqual([pancakes]);
  });

  it('refuses what is not known, not whole or there twice', () => {
    const errorsOf = (raw: unknown) => read(raw).errors;
    const milk = { name: 'Milk', ...label };
    for (const products of [
      [{ ...milk, fat: undefined }],
      [{ ...milk, kcal: -1 }],
      [{ ...milk, kcal: '100' }],
      [{ ...milk, name: ' ' }],
      [{ ...milk, sugar: 1 }],
      [milk, { ...milk, name: 'MILK' }],
      [null],
    ])
      expect(errorsOf({ products }), JSON.stringify(products)).toHaveLength(1);
    for (const change of [
      { servings: 0 },
      { products: [] },
      { products: [{ name: 'Eggs', grams: 0 }] },
      { products: [pancakes.products[0], pancakes.products[0]] },
    ])
      expect(errorsOf({ meals: [{ ...pancakes, ...change }] })).toHaveLength(1);
    for (const raw of [[], null, { workouts: [] }, { products: {} }])
      expect(errorsOf(raw)).toHaveLength(1);
    expect(readFoodFile('x', '{').errors).toHaveLength(1);
  });
});

describe('adding', () => {
  const next = importFood(planner, file, newId);

  it('brings products and the meals made of them', () => {
    expect(plannerError(next)).toBeNull();
    const [meal] = next.meals;
    if (!meal) throw new Error('No meal');
    // 350 + 50 kcal in two servings
    const logged = logMeal(next, { id: 'x', day: TODAY, servings: 1 }, meal);
    expect(foodTotal(logged.foodLogs).kcal).toBe(200);
  });

  it('brings nothing twice and leaves what is there', () => {
    expect(compareFood(next, file)).toEqual({
      ...{ products: [], knownProducts: 2, meals: [], knownMeals: 1, lost: [] },
    });
    expect(importFood(next, file, newId)).toBe(next);
    const other = read({
      products: [{ name: 'EGGS', ...label, kcal: 1 }],
      meals: [{ ...pancakes, name: 'Omelette' }],
    });
    const more = importFood(next, other, newId);
    expect(more.ingredients).toBe(next.ingredients);
    expect(more.meals.map(({ name }) => name)).toEqual([
      ...['Pancakes', 'Omelette'],
    ]);
    expect(more.meals[1]?.items).toEqual(more.meals[0]?.items);
  });

  it('leaves out a meal with a product that is nowhere', () => {
    const alone = read({ products: [], meals: [pancakes] });
    expect(compareFood(planner, alone)).toMatchObject({
      meals: [],
      lost: [
        { meal: 'Pancakes', product: 'flour' },
        { meal: 'Pancakes', product: 'Eggs' },
      ],
    });
    expect(importFood(planner, alone, newId)).toBe(planner);
  });
});

it('notices a label that does not add up', () => {
  expect(labelGap(label)).toBeNull(); // exactly 100
  expect(labelGap({ ...label, kcal: 106 })).toBeNull();
  expect(labelGap({ ...label, kcal: 80 })).toBe(100);
  expect(labelGap({ kcal: 0, protein: 0, fat: 0, carbs: 0 })).toBeNull();
});
