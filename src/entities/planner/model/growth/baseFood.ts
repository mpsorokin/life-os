// Products and meals that come with the app: they are there in the example, in an empty
// plan and after a restore. As with the exercises, the plan keeps only what the user
// changes in them, under the same id, so an id never changes or gets another meaning.
// The file has the shape of an import (imports/food.ts) with an id in every entry.
import { nameKey } from './catalogue.ts';
import base from './baseFood.json';
import type { Ingredient, Meal, Planner } from '../types.ts';

export const BASE_PRODUCTS: readonly Ingredient[] = base.products.map(
  ({ id, name, ...per100 }) => ({ id, name, per100 }),
);

export const BASE_MEALS: readonly Meal[] = base.meals.map(
  ({ id, name, servings, products }) => ({
    ...{ id, name, servings },
    items: products.flatMap((part): Meal['items'] => {
      const product = BASE_PRODUCTS.find((one) => one.name === part.name);
      return product ? [{ ingredientId: product.id, grams: part.grams }] : [];
    }),
  }),
);

interface Named {
  id: string;
  name: string;
}

// The user may have made a product before the app got it, or imported it. Then only
// theirs is there. Made once for a list of the plan.
function withBase<T extends Named>(base: readonly T[]) {
  const ids = new Set(base.map(({ id }) => id));
  const made = new WeakMap<readonly T[], T[]>();
  return (own: readonly T[]): T[] => {
    const known = made.get(own);
    if (known) return known;
    const ownIds = new Set(own.map(({ id }) => id));
    const names = new Set(
      own.filter(({ id }) => !ids.has(id)).map(({ name }) => nameKey(name)),
    );
    const all = [
      ...own,
      ...base.filter(
        ({ id, name }) => !ownIds.has(id) && !names.has(nameKey(name)),
      ),
    ];
    made.set(own, all);
    return all;
  };
}

const productsWith = withBase(BASE_PRODUCTS);
const mealsWith = withBase(BASE_MEALS);

export const allIngredients = (planner: Planner) =>
  productsWith(planner.ingredients);
export const allMeals = (planner: Planner) => mealsWith(planner.meals);

// By its id, or the user's own one that stands in the place of a base one
export function standIn<T extends Named>(
  all: readonly T[],
  base: readonly T[],
  id: string | undefined,
): T | undefined {
  const found = all.find((one) => one.id === id);
  const missing = found ? undefined : base.find((one) => one.id === id);
  return missing
    ? all.find(({ name }) => nameKey(name) === nameKey(missing.name))
    : found;
}
