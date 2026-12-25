// The weight on a bar or a dumbbell. It is also stored in kilograms, but it may be
// far below the weight of a person and needs more digits (weight.ts).
import type { WeightUnit } from './profile.ts';
import { KG_IN } from './weight.ts';

const MAX_KG = 1000;
const round = (value: number, parts: number) =>
  Math.round(value * parts) / parts;

// At most two digits after the point: “42.5”
export const formatLoad = (kg: number, units: WeightUnit = 'kg') =>
  String(round(kg / KG_IN[units], 100));

export const loadLabel = (kg: number, units: WeightUnit) =>
  `${formatLoad(kg, units)} ${units}`;

// “42,5”, “42.5” and an unfinished “42,” are read, null is not a weight. Hundredths
// are kept. Pounds take two more digits in kilograms, so they come back as typed.
export function parseLoad(
  text: string,
  units: WeightUnit = 'kg',
): number | null {
  const clean = text.trim().replace(',', '.');
  if (!/^(\d+(\.\d*)?|\.\d+)$/.test(clean)) return null;
  const kg = round(round(Number(clean), 100) * KG_IN[units], 10_000);
  return kg <= MAX_KG ? kg : null;
}
