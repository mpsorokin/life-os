// The journal of food: the user's own products, and how much of them was written down
// for a day. An entry keeps the name and the label of the product as they were then, so
// a corrected product changes only what comes after it.
import { indexBy, upsert } from '@/shared/lib/index.ts';
import { nameKey, tidyName } from './catalogue.ts';
import type { FoodLog, Ingredient, Nutrients, Planner } from '../types.ts';

/* Counting */

// Nothing is rounded here: only the numbers on the screen are.
const mapNutrients = (
  valueOf: (name: keyof Nutrients) => number,
): Nutrients => ({
  kcal: valueOf('kcal'),
  protein: valueOf('protein'),
  fat: valueOf('fat'),
  carbs: valueOf('carbs'),
});

export const nutrientsIn = (per100: Nutrients, grams: number): Nutrients =>
  mapNutrients((name) => (per100[name] * grams) / 100);

export function foodTotal(
  logs: readonly Pick<FoodLog, 'per100' | 'grams'>[],
): Nutrients {
  const parts = logs.map(({ per100, grams }) => nutrientsIn(per100, grams));
  return mapNutrients((name) =>
    parts.reduce((sum, part) => sum + part[name], 0),
  );
}

/* Products */

export const findIngredient = (planner: Planner, id: string) =>
  planner.ingredients.find((ingredient) => ingredient.id === id);

// Another product with this name that is still offered. An archived one does not hold
// its name.
export const ingredientNamed = (planner: Planner, name: string, id?: string) =>
  planner.ingredients.find(
    (other) =>
      other.id !== id &&
      !other.archived &&
      nameKey(other.name) === nameKey(name),
  );

// By the alphabet
export const ingredientsOf = (planner: Planner, archived = false) =>
  planner.ingredients
    .filter((ingredient) => Boolean(ingredient.archived) === archived)
    .sort((a, b) => a.name.localeCompare(b.name));

export interface FoundIngredients {
  recent: Ingredient[];
  others: Ingredient[];
}

const RECENT = 8;

// What can be added to a day. The recent ones are those of the last entries written
// down, whatever day they are of. Every word has to be in the name, in any order.
export function findIngredients(
  planner: Planner,
  query = '',
): FoundIngredients {
  const words = nameKey(query).split(' ').filter(Boolean);
  const found = ingredientsOf(planner).filter(({ name }) => {
    const key = nameKey(name);
    return words.every((word) => key.includes(word));
  });
  const byId = new Map(found.map((ingredient) => [ingredient.id, ingredient]));
  const recent = new Set<Ingredient>();
  for (let i = planner.foodLogs.length - 1; i >= 0; i -= 1) {
    if (recent.size === RECENT) break;
    const known = byId.get(planner.foodLogs[i]?.ingredientId ?? '');
    if (known) recent.add(known);
  }
  return {
    recent: [...recent],
    others: found.filter((ingredient) => !recent.has(ingredient)),
  };
}

// Adds a product or changes one. Without a name, or with that of another one, nothing
// changes.
export function saveIngredient(
  planner: Planner,
  ingredient: Ingredient,
): Planner {
  const name = tidyName(ingredient.name);
  if (!name || ingredientNamed(planner, name, ingredient.id)) return planner;
  return {
    ...planner,
    ingredients: upsert(planner.ingredients, { ...ingredient, name }),
  };
}

// An archived one is not offered any more. Its entries stay.
export function archiveIngredient(
  planner: Planner,
  id: string,
  archived: boolean,
): Planner {
  const ingredient = findIngredient(planner, id);
  return ingredient
    ? {
        ...planner,
        ingredients: upsert(planner.ingredients, { ...ingredient, archived }),
      }
    : planner;
}

/* Entries */

const onDay = indexBy<FoodLog>(({ day }) => day);

// In the order they were written down
export const foodOn = (planner: Planner, day: string) =>
  onDay(planner.foodLogs, day);

const isPortion = (grams: number) => Number.isFinite(grams) && grams > 0;

// Writes down a portion with the label the product has now. The id is that of the form,
// so a form that is sent twice makes one entry.
export function logFood(
  planner: Planner,
  entry: Pick<FoodLog, 'id' | 'day' | 'grams'>,
  ingredient: Ingredient,
): Planner {
  if (!isPortion(entry.grams)) return planner;
  const { id, name, per100 } =
    findIngredient(planner, ingredient.id) ?? ingredient;
  return {
    ...planner,
    foodLogs: upsert(planner.foodLogs, {
      ...{ id: entry.id, kind: 'ingredient', day: entry.day },
      ...{ grams: entry.grams, ingredientId: id, name, per100 },
    }),
  };
}

// Only the mass changes: the label is the one the entry was written down with.
export const setFoodGrams = (
  planner: Planner,
  id: string,
  grams: number,
): Planner =>
  isPortion(grams)
    ? {
        ...planner,
        foodLogs: planner.foodLogs.map((log) =>
          log.id === id ? { ...log, grams } : log,
        ),
      }
    : planner;

export const removeFood = (planner: Planner, id: string): Planner => ({
  ...planner,
  foodLogs: planner.foodLogs.filter((log) => log.id !== id),
});
