// A week of the journal of food, by the same sums as a day
import { weekOf } from '@/shared/lib/index.ts';
import { foodOn, foodTotal } from './food.ts';
import { targetsOn } from './foodTargets.ts';
import type { FoodTargets, Nutrients, Planner } from '../types.ts';

export interface FoodDay {
  day: string;
  total: Nutrients | null; // null: nothing was written down, which is not a zero
  targets: FoodTargets;
}

export interface FoodWeek {
  days: FoodDay[];
  total: Nutrients;
  average: Nutrients | null; // of the days with entries
  recorded: number; // days with entries
  empty: number; // days without them, up to today
}

export function foodWeek(
  planner: Planner,
  day: string,
  today: string,
): FoodWeek {
  const days = weekOf(day).map((date): FoodDay => {
    const logs = foodOn(planner, date);
    return {
      day: date,
      total: logs.length > 0 ? foodTotal(logs) : null,
      targets: targetsOn(planner, date),
    };
  });
  const total = foodTotal(
    days.flatMap(({ day: date }) => [...foodOn(planner, date)]),
  );
  const recorded = days.filter((one) => one.total !== null).length;
  const { kcal, protein, fat, carbs } = total;
  return {
    days,
    total,
    average:
      recorded > 0
        ? {
            kcal: kcal / recorded,
            protein: protein / recorded,
            fat: fat / recorded,
            carbs: carbs / recorded,
          }
        : null,
    recorded,
    empty: days.filter((one) => one.total === null && one.day <= today).length,
  };
}
