// The contents of a recipe or of an entry while they are typed
import {
  countedLabel,
  findIngredient,
  portionsTotal,
  servingOf,
  type Ingredient,
  type Meal,
  type Planner,
} from '@/entities/planner/index.ts';

export interface Typed {
  ingredientId: string;
  grams: number | null; // nothing typed yet, or no number
}

// Every mass is there, so it can be counted and saved.
export const areWhole = <T extends Typed>(
  parts: T[],
): parts is (T & { grams: number })[] =>
  parts.length > 0 && parts.every(({ grams }) => grams !== null);

// A product that is there already stays with its mass.
export const withPart = <T extends Typed>(parts: T[], part: T): T[] =>
  parts.some(({ ingredientId }) => ingredientId === part.ingredientId)
    ? parts
    : [...parts, part];

export const withGrams = <T extends Typed>(
  parts: T[],
  id: string,
  grams: number | null,
): T[] =>
  parts.map((part) => (part.ingredientId === id ? { ...part, grams } : part));

export const withoutPart = <T extends Typed>(parts: T[], id: string): T[] =>
  parts.filter(({ ingredientId }) => ingredientId !== id);

export const NO_PRODUCT =
  'A product of this recipe is not there any more. Correct the recipe first.';

// “One serving of 4: 200 kcal, …”
export function servingText(planner: Planner, meal: Meal): string {
  const parts = servingOf(planner, meal);
  return parts
    ? `One serving of ${meal.servings}: ${countedLabel(portionsTotal(parts))}`
    : NO_PRODUCT;
}

// The products of a recipe that were put away. It still counts them by their labels.
export const archivedIn = (planner: Planner, meal: Meal): Ingredient[] =>
  meal.items.flatMap(({ ingredientId }) => {
    const product = findIngredient(planner, ingredientId);
    return product?.archived ? [product] : [];
  });
