// Workouts, weight and habits of a period
import {
  habitShare,
  habitsOn,
  weighings,
  type Planner,
} from '@/entities/planner/index.ts';
import { addDays, eachDay, mondayOf } from '@/shared/lib/index.ts';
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

export interface HabitRow {
  id: string;
  name: string;
  color: string;
  done: number; // one done in part adds its share
  total: number;
}

export function habitRows(planner: Planner, range: Range): HabitRow[] {
  const rows = new Map(
    planner.habits.map(({ id, name, color }) => [
      id,
      { id, name, color, done: 0, total: 0 },
    ]),
  );
  for (const day of eachDay(range))
    for (const habit of habitsOn(planner, day)) {
      const row = rows.get(habit.id);
      if (!row) continue;
      row.total++;
      row.done += habitShare(planner, habit, day);
    }
  return [...rows.values()].filter(({ total }) => total > 0);
}

export function habitsShare(rows: HabitRow[]): number | null {
  const total = rows.reduce((sum, row) => sum + row.total, 0);
  return total === 0
    ? null
    : rows.reduce((sum, row) => sum + row.done, 0) / total;
}

export interface WeekRow extends Range {
  workouts: number;
  weight: number | null;
  habits: number | null;
}

// The last four weeks up to the end of the period, the latest first. The last one
// may be unfinished.
export const fourWeeks = (planner: Planner, to: string): WeekRow[] =>
  [0, 1, 2, 3].map((ago) => {
    const from = addDays(mondayOf(to), -7 * ago);
    const range = { from, to: ago === 0 ? to : addDays(from, 6) };
    return {
      ...range,
      workouts: workoutDays(planner, range),
      weight: meanWeight(planner, range),
      habits: habitsShare(habitRows(planner, range)),
    };
  });
