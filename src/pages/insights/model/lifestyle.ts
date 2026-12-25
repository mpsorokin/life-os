// Workouts, weight and habits of a period
import {
  bestSet,
  exerciseName,
  habitShare,
  habitsOn,
  weightAverage,
  type Planner,
} from '@/entities/planner/index.ts';
import { addDays, mondayOf } from '@/shared/lib/index.ts';
import { eachDay, isIn, type Range } from './period.ts';

export const workoutDays = (planner: Planner, range: Range) =>
  new Set(
    planner.workouts
      .filter(({ done, date }) => done && isIn(range, date))
      .map(({ date }) => date),
  ).size;

export const weightsIn = (planner: Planner, range: Range) =>
  Object.entries(planner.weights)
    .filter(([day]) => isIn(range, day))
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([day, kg]) => ({ day, kg }));

// The mean of what was measured, null: nothing was
export function meanWeight(planner: Planner, range: Range): number | null {
  const weights = weightsIn(planner, range);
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

export interface ExerciseRow {
  exercise: string;
  now: number; // the most reps in a set
  before: number | null;
}

// The best set of the last four weeks and of the four before, by reps alone,
// whatever the weight was.
export function bestSets(planner: Planner, to: string): ExerciseRow[] {
  const best = (range: Range) => {
    const sets = new Map<string, { exercise: string; reps: number }>();
    for (const { done, date, items } of planner.workouts)
      if (done && isIn(range, date))
        for (const item of items) {
          const { exerciseId } = item;
          const reps = bestSet(item);
          if (reps > (sets.get(exerciseId)?.reps ?? 0))
            sets.set(exerciseId, {
              exercise: exerciseName(planner, item),
              reps,
            });
        }
    return sets;
  };
  const before = best({ from: addDays(to, -55), to: addDays(to, -28) });
  return [...best({ from: addDays(to, -27), to })].map(
    ([id, { exercise, reps }]) => ({
      exercise,
      now: reps,
      before: before.get(id)?.reps ?? null,
    }),
  );
}

export interface WeightPoint {
  day: string;
  kg: number | undefined; // measured on that day
  average: number | null; // over the 7 days up to it
}

export const weightLine = (planner: Planner, range: Range): WeightPoint[] =>
  eachDay(range).map((day) => ({
    day,
    kg: planner.weights[day],
    average: weightAverage(planner, day),
  }));
