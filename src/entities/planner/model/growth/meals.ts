// Meals: recipes of a few products, and their portions in the journal. A recipe keeps the
// mass of the whole, a portion the mass in one serving, both without rounding.
import { upsert } from '@/shared/lib/index.ts';
import { allIngredients, allMeals, BASE_MEALS, standIn } from './baseFood.ts';
import { tidyName } from './catalogue.ts';
import {
  byName,
  findIngredient,
  findNamed,
  isPortion,
  sameNamed,
} from './food.ts';
import type { FoodPart, Ingredient, Meal, MealLog, Planner } from '../types.ts';

export const findMeal = (planner: Planner, id: string | undefined) =>
  standIn(allMeals(planner), BASE_MEALS, id);

export const mealNamed = (planner: Planner, name: string, id?: string) =>
  sameNamed(allMeals(planner), name, id);

export const mealsOf = (planner: Planner, archived = false) =>
  byName(allMeals(planner), archived);

// A product or a meal in one list. The id says which, so it is not that of the product.
export type FoodChoice = { id: string; name: string; archived?: boolean } & (
  | { kind: 'ingredient'; ingredient: Ingredient }
  | { kind: 'meal'; meal: Meal }
);

// Both together, the last ones written down first
export const findFood = (planner: Planner, query = '') =>
  findNamed(
    [
      ...allMeals(planner).map((meal): FoodChoice => {
        const { id, name, archived } = meal;
        return { id: `meal:${id}`, name, archived, kind: 'meal', meal };
      }),
      ...allIngredients(planner).map((ingredient): FoodChoice => {
        const { id, name, archived } = ingredient;
        return {
          ...{ id: `ingredient:${id}`, name, archived },
          ...{ kind: 'ingredient', ingredient },
        };
      }),
    ],
    query,
    planner.foodLogs,
    (log) =>
      log.kind === 'meal'
        ? `meal:${log.mealId}`
        : `ingredient:${log.ingredientId}`,
  );

const areParts = (parts: readonly { ingredientId: string; grams: number }[]) =>
  parts.length > 0 &&
  parts.every(({ grams }) => isPortion(grams)) &&
  new Set(parts.map(({ ingredientId }) => ingredientId)).size === parts.length;

// One serving by the labels the products have now. Null if a product is not there: to
// count without it would say less than was eaten.
export function servingOf(planner: Planner, meal: Meal): FoodPart[] | null {
  const parts = meal.items.flatMap(({ ingredientId, grams }): FoodPart[] => {
    const product = findIngredient(planner, ingredientId);
    if (!product) return [];
    const { name, per100 } = product;
    return [{ ingredientId, name, per100, grams: grams / meal.servings }];
  });
  return parts.length === meal.items.length ? parts : null;
}

// Adds a meal or changes one. Without a name or a product, or with the name of another
// one, nothing changes.
export function saveMeal(planner: Planner, meal: Meal): Planner {
  const name = tidyName(meal.name);
  const isRight = name && isPortion(meal.servings) && areParts(meal.items);
  if (!isRight || mealNamed(planner, name, meal.id)) return planner;
  return { ...planner, meals: upsert(planner.meals, { ...meal, name }) };
}

// An archived one is not offered any more. Its entries stay.
export function archiveMeal(
  planner: Planner,
  id: string,
  archived: boolean,
): Planner {
  const meal = findMeal(planner, id);
  return meal
    ? { ...planner, meals: upsert(planner.meals, { ...meal, archived }) }
    : planner;
}

// Writes down some servings by the recipe as it is now. The id is that of the form, so
// a form that is sent twice makes one entry.
export function logMeal(
  planner: Planner,
  entry: Pick<MealLog, 'id' | 'day' | 'time' | 'servings'>,
  meal: Meal,
): Planner {
  const { id, day, time, servings } = entry;
  const recipe = findMeal(planner, meal.id) ?? meal;
  const parts = servingOf(planner, recipe);
  if (!isPortion(servings) || !parts) return planner;
  const { id: mealId, name } = recipe;
  return {
    ...planner,
    foodLogs: upsert(planner.foodLogs, {
      ...{ id, kind: 'meal', day, servings, mealId, name, parts },
      ...(time !== undefined && { time }),
    }),
  };
}

// Changes what was in this one entry. The recipe and the other entries stay.
export const changeMealLog = (
  planner: Planner,
  id: string,
  change: Pick<MealLog, 'servings' | 'parts'>,
): Planner =>
  isPortion(change.servings) && areParts(change.parts)
    ? {
        ...planner,
        foodLogs: planner.foodLogs.map((log) =>
          log.id === id && log.kind === 'meal' ? { ...log, ...change } : log,
        ),
      }
    : planner;
