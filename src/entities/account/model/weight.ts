// Weight is stored in kilograms whatever the units on the screen are.
import type { WeightUnit } from './profile.ts';

export const KG_IN = { kg: 1, lb: 0.45359237 };

export const formatWeight = (kg: number, units: WeightUnit = 'kg') =>
  (kg / KG_IN[units]).toFixed(1);

export const weightLabel = (kg: number, units: WeightUnit) =>
  `${formatWeight(kg, units)} ${units}`;

// “Down 0.4 kg”. Goes by the numbers as they are shown: two that look the same are no
// change, and the difference is the one between them.
export function weightChange(
  now: number,
  before: number,
  units: WeightUnit,
): string {
  const [a = 0, b = 0] = [now, before].map((kg) =>
    Math.round(Number(formatWeight(kg, units)) * 10),
  );
  return a === b
    ? 'No change'
    : `${a < b ? 'Down' : 'Up'} ${(Math.abs(a - b) / 10).toFixed(1)} ${units}`;
}

const LEAST = 20;
const MOST = 400;

// What a field for the weight takes
export const weightHint = (units: WeightUnit) =>
  `A weight from ${Number(formatWeight(LEAST, units))} to ${Number(formatWeight(MOST, units))} ${units}`;

// “80,25” and “80.25” → 80.3; null if it is not a weight. Pounds keep one more
// digit: otherwise they would come back changed.
export function parseWeight(
  text: string,
  units: WeightUnit = 'kg',
): number | null {
  if (!/^\d+([.,]\d+)?$/.test(text.trim())) return null;
  const shown = Math.round(Number(text.replace(',', '.')) * 10) / 10;
  const kg = Math.round(shown * KG_IN[units] * 100) / 100;
  return kg >= LEAST && kg <= MOST ? kg : null;
}
