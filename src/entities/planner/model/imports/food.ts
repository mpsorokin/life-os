// A file of products and meals, such as those of the old gym tracker. It only adds: what
// has the same name in the plan stays as it is. A file with anything unexpected in it is
// not used at all.
import { counted, isRecord } from '@/shared/lib/index.ts';
import { nameKey, tidyName } from '../growth/catalogue.ts';
import { ingredientNamed, isPortion, saveIngredient } from '../growth/food.ts';
import { mealNamed, saveMeal } from '../growth/meals.ts';
import type { Meal, Nutrients, Planner } from '../types.ts';
import { strange } from './read.ts';

export interface FoundProduct {
  name: string;
  per100: Nutrients;
}
export interface FoundMeal {
  name: string;
  servings: number;
  products: { name: string; grams: number }[];
}
export interface FoodFile {
  name: string;
  products: FoundProduct[];
  meals: FoundMeal[];
  errors: string[];
}

/* Reading */

const NUTRIENTS = ['kcal', 'protein', 'fat', 'carbs'] as const;
const NOT_FOOD =
  'This is not a file with products and meals. A backup of this planner is restored with “Restore from a file”.';

const isAmount = (raw: unknown): raw is number =>
  typeof raw === 'number' && Number.isFinite(raw) && raw >= 0;
const isMass = (raw: unknown): raw is number =>
  typeof raw === 'number' && isPortion(raw);
const nameOf = (raw: unknown) => (typeof raw === 'string' ? tidyName(raw) : '');

// The entry, or what is wrong with it
function readProduct(raw: unknown): FoundProduct | string {
  if (!isRecord(raw)) return 'is not a product';
  const wrong = strange(raw, ['name', ...NUTRIENTS]);
  if (wrong) return wrong;
  const name = nameOf(raw.name);
  if (!name) return 'has no name';
  const { kcal, protein, fat, carbs } = raw;
  if (![kcal, protein, fat, carbs].every(isAmount))
    return `(${name}) has to have ${NUTRIENTS.join(', ')} for 100 g, each a number from zero`;
  return { name, per100: { kcal, protein, fat, carbs } as Nutrients };
}

function readMeal(raw: unknown): FoundMeal | string {
  if (!isRecord(raw)) return 'is not a meal';
  const wrong = strange(raw, ['name', 'servings', 'products']);
  if (wrong) return wrong;
  const name = nameOf(raw.name);
  if (!name) return 'has no name';
  const { servings, products } = raw;
  if (!isMass(servings))
    return `(${name}) has to have servings, more than zero`;
  if (!Array.isArray(products) || products.length === 0)
    return `(${name}) has no list of products`;
  const parts: FoundMeal['products'] = [];
  for (const part of products as unknown[]) {
    const product = isRecord(part) ? nameOf(part.name) : '';
    if (!isRecord(part) || !product || strange(part, ['name', 'grams']))
      return `(${name}) has a product that cannot be read`;
    if (!isMass(part.grams))
      return `(${name}) has to have a mass of ${product}, more than zero`;
    if (parts.some((other) => nameKey(other.name) === nameKey(product)))
      return `(${name}) has ${product} twice`;
    parts.push({ name: product, grams: part.grams });
  }
  return { name, servings, products: parts };
}

export function readFoodFile(name: string, text: string): FoodFile {
  const file: FoodFile = { name, products: [], meals: [], errors: [] };
  const fail = (error: string) => {
    file.errors.push(error);
    return file;
  };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return fail('This is not JSON, or the file is cut short.');
  }
  if (!isRecord(raw)) return fail(NOT_FOOD);
  const { products = [], meals = [] } = raw;
  if (
    strange(raw, ['products', 'meals']) ||
    !Array.isArray(products) ||
    !Array.isArray(meals)
  )
    return fail(NOT_FOOD);

  const readList = <T extends { name: string }>(
    list: unknown[],
    what: string,
    read: (entry: unknown) => T | string,
  ): T[] => {
    const seen = new Set<string>();
    return list.flatMap((entry, i) => {
      const found = read(entry);
      const isTwice =
        typeof found !== 'string' && seen.has(nameKey(found.name));
      if (typeof found === 'string' || isTwice) {
        const wrong = typeof found === 'string' ? found : 'is there twice';
        fail(`${what} ${i + 1} ${wrong}.`);
        return [];
      }
      seen.add(nameKey(found.name));
      return [found];
    });
  };
  file.products = readList(products, 'Product', readProduct);
  file.meals = readList(meals, 'Meal', readMeal);
  return file;
}

/* Comparing with the plan */

export interface FoodPreview {
  products: FoundProduct[]; // new ones
  knownProducts: number;
  meals: FoundMeal[]; // new ones that can be added
  knownMeals: number;
  lost: { meal: string; product: string }[]; // products that are nowhere
}

export function compareFood(planner: Planner, file: FoodFile): FoodPreview {
  const products = file.products.filter(
    ({ name }) => !ingredientNamed(planner, name),
  );
  const added = new Set(products.map(({ name }) => nameKey(name)));
  const fresh = file.meals.filter(({ name }) => !mealNamed(planner, name));
  const lost = fresh.flatMap((meal) =>
    meal.products
      .filter(
        ({ name }) =>
          !added.has(nameKey(name)) && !ingredientNamed(planner, name),
      )
      .map(({ name }) => ({ meal: meal.name, product: name })),
  );
  return {
    products,
    knownProducts: file.products.length - products.length,
    meals: fresh.filter(({ name }) => !lost.some(({ meal }) => meal === name)),
    knownMeals: file.meals.length - fresh.length,
    lost,
  };
}

// “9 products, 2 meals”
export const foodImportLabel = ({
  products,
  meals,
}: Pick<FoodPreview, 'products' | 'meals'>) =>
  [
    products.length > 0 && counted(products.length, 'product'),
    meals.length > 0 && counted(meals.length, 'meal'),
  ]
    .filter(Boolean)
    .join(', ');

// The meals take the products of the plan where the names are the same.
export function importFood(
  planner: Planner,
  file: FoodFile,
  newId: () => string,
): Planner {
  const { products, meals } = compareFood(planner, file);
  const stocked = products.reduce(
    (plan, product) => saveIngredient(plan, { id: newId(), ...product }),
    planner,
  );
  return meals.reduce((plan, { name, servings, products: parts }) => {
    const items = parts.flatMap(({ name: product, grams }): Meal['items'] => {
      const known = ingredientNamed(plan, product);
      return known ? [{ ingredientId: known.id, grams }] : [];
    });
    return saveMeal(plan, { id: newId(), name, servings, items });
  }, stocked);
}

/* A label that does not add up */

const PER_GRAM = { protein: 4, fat: 9, carbs: 4 };

// What protein, fat and carbs come to, if that is far from the calories of the label.
// Fibre and rounding explain a small difference, so null is no proof that it is right.
export function labelGap({ kcal, protein, fat, carbs }: Nutrients) {
  const sum =
    protein * PER_GRAM.protein + fat * PER_GRAM.fat + carbs * PER_GRAM.carbs;
  return Math.abs(kcal - sum) > Math.max(5, sum * 0.08) ? sum : null;
}
