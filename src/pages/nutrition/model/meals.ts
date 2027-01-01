// The contents of a recipe or of an entry while they are typed
import {
  countedLabels,
  exactLabels,
  findIngredient,
  gramsLabel,
  portionsTotal,
  servingOf,
  type FoodChoice,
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

const servingName = ({ servings }: Meal) =>
  servings === 1 ? '1 serving' : `One serving of ${servings}`;

// “One serving of 4: 200 kcal”. The other nutrients stand under the field, for as much
// as was eaten.
export function servingText(planner: Planner, meal: Meal): string {
  const parts = servingOf(planner, meal);
  return parts
    ? `${servingName(meal)}: ${countedLabels(portionsTotal(parts)).kcal} kcal`
    : NO_PRODUCT;
}

// A line breaks between the numbers and not inside one.
const whole = (text: string) => text.replaceAll(' ', '\u00a0');

// Under a name in the catalogue: “100 g · 73 kcal”, then the rest
export const labelLines = (
  amount: string,
  { kcal, protein, fat, carbs }: ReturnType<typeof countedLabels>,
) => [
  `${amount} · ${kcal} kcal`,
  [`Protein ${protein} ·`, `Fat ${fat} ·`, `Carbs ${carbs}`]
    .map(whole)
    .join(' '),
];

export function servingLines(planner: Planner, meal: Meal): string[] {
  const parts = servingOf(planner, meal);
  return parts
    ? labelLines(servingName(meal), countedLabels(portionsTotal(parts)))
    : [NO_PRODUCT];
}

const PARTS_SHOWN = 2;

export interface FoodNote {
  kind?: 'Product' | 'Recipe';
  kcal?: string;
  detail?: string;
}

// Keep the quantity and unit separate so the picker can align the calorie column.
export function foodNote(planner: Planner, food: FoodChoice): FoodNote {
  if (food.kind === 'ingredient')
    return { kind: 'Product', kcal: exactLabels(food.ingredient.per100).kcal };
  const parts = servingOf(planner, food.meal);
  if (!parts) return { kind: 'Recipe', detail: NO_PRODUCT };
  const names = parts
    .slice(0, PARTS_SHOWN)
    .map(({ name, grams }) => `${name} ${gramsLabel(grams)}`);
  const more = parts.length - names.length;
  return {
    kind: 'Recipe',
    kcal: countedLabels(portionsTotal(parts)).kcal,
    detail: [names.join(', '), more > 0 && `${more} more`]
      .filter(Boolean)
      .join(' and '),
  };
}

// The products of a recipe that were put away. It still counts them by their labels.
export const archivedIn = (planner: Planner, meal: Meal): Ingredient[] =>
  meal.items.flatMap(({ ingredientId }) => {
    const product = findIngredient(planner, ingredientId);
    return product?.archived ? [product] : [];
  });
