// About how much a day takes, worked out from the body. It is a formula for adults
// (Mifflin–St Jeor) and not a measurement, so it only fills in the form of the targets.
import type { FoodTargets, Nutrients } from '../types.ts';

export type Sex = 'male' | 'female';

export const ACTIVITIES = [
  ['none', 'Little or no exercise', 1.2],
  ['light', 'Light, 1–3 days a week', 1.375],
  ['moderate', 'Moderate, 3–5 days a week', 1.55],
  ['hard', 'Hard, 6–7 days a week', 1.725],
  ['extreme', 'Very hard, or physical work as well', 1.9],
] as const;
export type Activity = (typeof ACTIVITIES)[number][0];

export interface Body {
  sex: Sex;
  age: number;
  height: number; // cm
  kg: number;
  activity: Activity;
}

// Grams for a kilogram of the body. The carbs are what is left.
export const PER_KG = { protein: 2.4, fat: 0.8 };

export function dailyNeeds(body: Body): Nutrients {
  const { sex, age, height, kg, activity } = body;
  const atRest =
    10 * kg + 6.25 * height - 5 * age + (sex === 'male' ? 5 : -161);
  const factor = ACTIVITIES.find(([id]) => id === activity)?.[2] ?? 1;
  const kcal = Math.round(atRest * factor);
  const protein = Math.round(kg * PER_KG.protein);
  const fat = Math.round(kg * PER_KG.fat);
  const carbs = Math.max(0, Math.round((kcal - protein * 4 - fat * 9) / 4));
  return { kcal, protein, fat, carbs };
}

const within = (from: number, to: number) => (text: string) => {
  const value = Number(text.trim());
  return /^\d{1,3}$/.test(text.trim()) && value >= from && value <= to
    ? value
    : null;
};
export const parseAge = within(18, 100);
export const parseHeight = within(100, 250);

// What is still to go. Null: no target, or it is reached. Less than the screen would
// show counts as reached.
export function leftToTargets(
  targets: FoodTargets,
  total: Nutrients,
): FoodTargets {
  const left = (name: keyof Nutrients) => {
    const target = targets[name];
    const rest = target === null ? 0 : target - total[name];
    return rest >= (name === 'kcal' ? 0.5 : 0.05) ? rest : null;
  };
  return {
    kcal: left('kcal'),
    protein: left('protein'),
    fat: left('fat'),
    carbs: left('carbs'),
  };
}
