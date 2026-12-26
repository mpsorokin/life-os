// Amounts of food as they are typed and shown
import type { Nutrients } from '@/entities/planner/index.ts';

// “12,5” and “12.5” → 12.5, as exact as it was typed; null if it is not an amount
export function parseAmount(text: string): number | null {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return null;
  const value = Number(text.replace(',', '.'));
  return Number.isFinite(value) ? value : null;
}

// A portion weighs something.
export const parseGrams = (text: string) => parseAmount(text) || null;

const nutrients = (
  { kcal, protein, fat, carbs }: Nutrients,
  shown: (value: number, digits: number) => number,
) => ({
  kcal: String(shown(kcal, 0)),
  protein: `${shown(protein, 1)} g`,
  fat: `${shown(fat, 1)} g`,
  carbs: `${shown(carbs, 1)} g`,
});

const rounded = (value: number, digits: number) =>
  Math.round(value * 10 ** digits) / 10 ** digits;

// What was counted: whole calories and tenths of a gram
export const countedLabels = (value: Nutrients) => nutrients(value, rounded);

const inWords = (labels: ReturnType<typeof countedLabels>) =>
  `${labels.kcal} kcal, protein ${labels.protein}, fat ${labels.fat}, carbs ${labels.carbs}`;

// “300 kcal, protein 15 g, fat 12 g, carbs 33 g”
export const countedLabel = (value: Nutrients) => inWords(countedLabels(value));

// What was typed from a label, without rounding
export const per100Label = (value: Nutrients) =>
  `Per 100 g: ${inWords(nutrients(value, (exact) => exact))}`;
