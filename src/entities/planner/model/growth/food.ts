// The journal of food: products, the user's own and those of the app, and what was written down for a day. An
// entry keeps the names and the labels as they were then, so a corrected product changes
// only what comes after it. Meals made of products are in meals.ts.
import { indexBy, upsert } from '@/shared/lib/index.ts';
import { allIngredients, BASE_PRODUCTS, standIn } from './baseFood.ts';
import { nameKey, tidyName } from './catalogue.ts';
import type {
  FoodLog,
  Ingredient,
  IngredientLog,
  Nutrients,
  Planner,
} from '../types.ts';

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

export interface Portion {
  per100: Nutrients;
  grams: number;
}

export function portionsTotal(portions: readonly Portion[]): Nutrients {
  const parts = portions.map(({ per100, grams }) => nutrientsIn(per100, grams));
  return mapNutrients((name) =>
    parts.reduce((sum, part) => sum + part[name], 0),
  );
}

// The only place where the mass in one serving is multiplied by the servings
export const scaled = <T extends Portion>(
  parts: readonly T[],
  servings: number,
): T[] => parts.map((part) => ({ ...part, grams: part.grams * servings }));

export const foodTotal = (logs: readonly FoodLog[]): Nutrients =>
  portionsTotal(
    logs.flatMap((log): Portion[] =>
      log.kind === 'meal' ? scaled(log.parts, log.servings) : [log],
    ),
  );

/* What can be added */

interface Named {
  id: string;
  name: string;
  archived?: boolean;
}

// Another one with this name that is still offered. An archived one does not hold its
// name.
export const sameNamed = <T extends Named>(
  list: readonly T[],
  name: string,
  id?: string,
) =>
  list.find(
    (other) =>
      other.id !== id &&
      !other.archived &&
      nameKey(other.name) === nameKey(name),
  );

// By the alphabet
export const byName = <T extends Named>(list: readonly T[], archived = false) =>
  list
    .filter((item) => Boolean(item.archived) === archived)
    .sort((a, b) => a.name.localeCompare(b.name));

export interface FoundFood<T> {
  recent: T[];
  others: T[];
}

const RECENT = 8;

// The recent ones are those of the last entries written down, whatever day they are of.
// Every word has to be in the name, in any order.
export function findNamed<T extends Named>(
  list: readonly T[],
  query: string,
  logs: readonly FoodLog[],
  idOf: (log: FoodLog) => string | undefined,
): FoundFood<T> {
  const words = nameKey(query).split(' ').filter(Boolean);
  const found = byName(list).filter(({ name }) => {
    const key = nameKey(name);
    return words.every((word) => key.includes(word));
  });
  const byId = new Map(found.map((item) => [item.id, item]));
  const recent = new Set<T>();
  for (let i = logs.length - 1; i >= 0 && recent.size < RECENT; i -= 1) {
    const log = logs[i];
    const known = log && byId.get(idOf(log) ?? '');
    if (known) recent.add(known);
  }
  return {
    recent: [...recent],
    others: found.filter((item) => !recent.has(item)),
  };
}

/* Products */

export const findIngredient = (planner: Planner, id: string) =>
  standIn(allIngredients(planner), BASE_PRODUCTS, id);

export const ingredientNamed = (planner: Planner, name: string, id?: string) =>
  sameNamed(allIngredients(planner), name, id);

export const ingredientsOf = (planner: Planner, archived = false) =>
  byName(allIngredients(planner), archived);

export const findIngredients = (planner: Planner, query = '') =>
  findNamed(allIngredients(planner), query, planner.foodLogs, (log) =>
    log.kind === 'ingredient' ? log.ingredientId : undefined,
  );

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

// Of a mass and of servings alike
export const isPortion = (value: number) => Number.isFinite(value) && value > 0;

// Writes down a portion with the label the product has now. The id is that of the form,
// so a form that is sent twice makes one entry.
export function logFood(
  planner: Planner,
  entry: Pick<IngredientLog, 'id' | 'day' | 'time' | 'grams'>,
  ingredient: Ingredient,
): Planner {
  if (!isPortion(entry.grams)) return planner;
  const { id, name, per100 } =
    findIngredient(planner, ingredient.id) ?? ingredient;
  return {
    ...planner,
    foodLogs: upsert(planner.foodLogs, {
      ...{ id: entry.id, kind: 'ingredient', day: entry.day },
      ...(entry.time !== undefined && { time: entry.time }),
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
          log.id === id && log.kind === 'ingredient' ? { ...log, grams } : log,
        ),
      }
    : planner;

// Of a product and of a meal alike. Undefined: it is not known when.
export const setFoodTime = (
  planner: Planner,
  id: string,
  time: string | undefined,
): Planner => ({
  ...planner,
  foodLogs: planner.foodLogs.map((log) =>
    log.id === id && log.time !== time ? { ...log, time } : log,
  ),
});

// Writes the same down for another day: what was in it then, not what the product or
// the recipe says now. The time is not that of the first one.
export function repeatFood(
  planner: Planner,
  id: string,
  copy: Pick<FoodLog, 'id' | 'day' | 'time'>,
): Planner {
  const log = planner.foodLogs.find((other) => other.id === id);
  if (!log) return planner;
  const again = { ...log, time: undefined, ...copy };
  return { ...planner, foodLogs: upsert(planner.foodLogs, again) };
}

export const removeFood = (planner: Planner, id: string): Planner => ({
  ...planner,
  foodLogs: planner.foodLogs.filter((log) => log.id !== id),
});
