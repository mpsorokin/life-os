// Food as it is shown. Nothing is rounded before this.
import type { FoodLog, FoodTargets, Nutrients } from '../types.ts';
import { counted } from '@/shared/lib/index.ts';

const rounded = (value: number, digits: number) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

export const NUTRIENTS = [
  ['kcal', 'Calories'],
  ['protein', 'Protein'],
  ['fat', 'Fat'],
  ['carbs', 'Carbs'],
] as const satisfies [keyof Nutrients, string][];

// Whole calories and tenths of a gram: “300 kcal”, “12.5 g”
export const nutrientLabel = (name: keyof Nutrients, value: number) =>
  name === 'kcal' ? `${rounded(value, 0)} kcal` : `${rounded(value, 1)} g`;

const nutrients = (
  { kcal, protein, fat, carbs }: Nutrients,
  shown: (value: number, digits: number) => number,
) => ({
  kcal: String(shown(kcal, 0)),
  protein: `${shown(protein, 1)} g`,
  fat: `${shown(fat, 1)} g`,
  carbs: `${shown(carbs, 1)} g`,
});

export const countedLabels = (value: Nutrients) => nutrients(value, rounded);

// As they were typed from a label
export const exactLabels = (value: Nutrients) =>
  nutrients(value, (exact) => exact);

const inWords = (labels: ReturnType<typeof countedLabels>) =>
  `${labels.kcal} kcal, protein ${labels.protein}, fat ${labels.fat}, carbs ${labels.carbs}`;

// “300 kcal, protein 15 g, fat 12 g, carbs 33 g”
export const countedLabel = (value: Nutrients) => inWords(countedLabels(value));

// What was typed from a label, without rounding
export const per100Label = (value: Nutrients) =>
  `Per 100 g: ${inWords(exactLabels(value))}`;

// A third of 100 g is “33.3 g”
export const gramsLabel = (grams: number) => `${rounded(grams, 1)} g`;

export const servingsLabel = (servings: number) =>
  counted(rounded(servings, 2), 'serving');

// How much of it there was: “150 g”, “0.5 servings”
export const portionLabel = (log: FoodLog) =>
  log.kind === 'meal' ? servingsLabel(log.servings) : `${log.grams} g`;

// “2000 kcal, protein 120 g”, only what there is a target for
export const targetsLabel = (targets: FoodTargets) =>
  NUTRIENTS.flatMap(([name, title]) => {
    const value = targets[name];
    if (value === null) return [];
    const label = nutrientLabel(name, value);
    return name === 'kcal' ? label : `${title.toLowerCase()} ${label}`;
  }).join(', ') || 'No targets';
