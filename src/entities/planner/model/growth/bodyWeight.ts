// The weight of the body: one value a day, in kilograms. A day without one is left out
// everywhere and never counts as zero.
import { addDays, eachDay } from '@/shared/lib/index.ts';
import { isGoalActive } from './goals.ts';
import type { DayRange } from './performed.ts';
import type { Goal, Planner } from '../types.ts';

export interface Weighing {
  day: string;
  kg: number;
}

export function setWeight(
  planner: Planner,
  day: string,
  kg: number | null,
): Planner {
  const weights = { ...planner.weights };
  if (kg === null) delete weights[day];
  else weights[day] = kg;
  return { ...planner, weights };
}

// Oldest first
export const weighings = (planner: Planner, range?: DayRange): Weighing[] =>
  Object.entries(planner.weights)
    .filter(([day]) => !range || (day >= range.from && day <= range.to))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, kg]) => ({ day, kg }));

export const lastWeighing = (planner: Planner): Weighing | null =>
  weighings(planner).at(-1) ?? null;

export interface WeightWeek extends DayRange {
  count: number;
  average: number | null; // null: nothing was measured
}

// The 7 days up to and including the given one
export function weightWeek(planner: Planner, day: string): WeightWeek {
  const range = { from: addDays(day, -6), to: day };
  const values = eachDay(range).flatMap((date) => planner.weights[date] ?? []);
  return {
    ...range,
    count: values.length,
    average:
      values.length > 0
        ? values.reduce((sum, kg) => sum + kg, 0) / values.length
        : null,
  };
}

export const weightAverage = (planner: Planner, day: string) =>
  weightWeek(planner, day).average;

export interface WeightPoint {
  day: string;
  kg: number | undefined; // measured on that day
  average: number | null; // over the 7 days up to it, those before the range too
}

export const weightLine = (planner: Planner, range: DayRange): WeightPoint[] =>
  eachDay(range).map((day) => ({
    day,
    kg: planner.weights[day],
    average: weightAverage(planner, day),
  }));

// The goals that count the weight: the active ones or, if there are none, the paused
export function weightGoals(planner: Planner): Goal[] {
  const goals = planner.goals.filter(
    ({ progress, completed }) =>
      !completed && progress?.kind === 'value' && progress.source === 'weight',
  );
  const active = goals.filter(isGoalActive);
  return active.length > 0 ? active : goals;
}
