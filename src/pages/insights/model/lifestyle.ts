// Workouts, weight and habits of a period
import {
  habitPeriod,
  habitResults,
  weighings,
  type HabitPeriod,
  type Planner,
} from '@/entities/planner/index.ts';
import { addDays, mondayOf } from '@/shared/lib/index.ts';
import { isIn, type Range } from './period.ts';

export const workoutDays = (planner: Planner, range: Range) =>
  new Set(
    planner.workouts
      .filter(({ done, date }) => done && isIn(range, date))
      .map(({ date }) => date),
  ).size;

// The mean of what was measured, null: nothing was
export function meanWeight(planner: Planner, range: Range): number | null {
  const weights = weighings(planner, range);
  return weights.length === 0
    ? null
    : weights.reduce((sum, { kg }) => sum + kg, 0) / weights.length;
}

export interface HabitRow extends HabitPeriod {
  id: string;
  name: string;
  color: string;
}

// The habits that the period asked for or that were done in it
export const habitRows = (
  planner: Planner,
  range: Range,
  today: string,
): HabitRow[] =>
  planner.habits
    .map((habit) => ({
      id: habit.id,
      name: habit.name,
      color: habit.color,
      ...habitPeriod(planner, habit, range, today),
    }))
    .filter(
      ({ days, fixed, weekly, current }) =>
        days + fixed.total + weekly.weeks > 0 || current !== null,
    );

// Out of the set days, or out of the goals of whole weeks. null: there are none
export function habitsShare(
  rows: HabitRow[],
  by: 'fixed' | 'weekly',
): number | null {
  const total = rows.reduce((sum, row) => sum + row[by].total, 0);
  return total === 0
    ? null
    : rows.reduce((sum, row) => sum + row[by].done, 0) / total;
}

export interface WeekRow extends Range {
  workouts: number;
  weight: number | null;
  habits: number | null; // of set days
  weekly: { done: number; total: number }; // days out of the goals of the week
}

// The last four weeks up to the end of the period, the latest first. The last one
// may be unfinished.
export const fourWeeks = (planner: Planner, to: string): WeekRow[] =>
  [0, 1, 2, 3].map((ago) => {
    const from = addDays(mondayOf(to), -7 * ago);
    const range = { from, to: ago === 0 ? to : addDays(from, 6) };
    const { habits, weekly } = habitResults(planner, from, range.to);
    return {
      ...range,
      workouts: workoutDays(planner, range),
      weight: meanWeight(planner, range),
      habits: habits.total === 0 ? null : habits.done / habits.total,
      weekly,
    };
  });
