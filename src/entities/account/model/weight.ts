// Weight is stored in kilograms whatever the units on the screen are.
import type { WeightUnit } from './profile.ts';

export const KG_IN = { kg: 1, lb: 0.45359237 };

export const formatWeight = (kg: number, units: WeightUnit = 'kg') =>
  (kg / KG_IN[units]).toFixed(1);

export const weightLabel = (kg: number, units: WeightUnit) =>
  `${formatWeight(kg, units)} ${units}`;

// “80,25” and “80.25” → 80.3; null if it is not a weight. Pounds keep one more
// digit: otherwise they would come back changed.
export function parseWeight(
  text: string,
  units: WeightUnit = 'kg',
): number | null {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return null;
  const shown = Math.round(Number(text.replace(',', '.')) * 10) / 10;
  const kg = Math.round(shown * KG_IN[units] * 100) / 100;
  return kg >= 20 && kg <= 400 ? kg : null;
}
