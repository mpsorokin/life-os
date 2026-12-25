// What was really done in the gym: the marked sets of the finished workouts. The card of
// an exercise, Insights and the tables count from here, so their numbers agree.
import { findExercise } from './catalogue.ts';
import { doneSets, volumeOf } from './sets.ts';
import type { Muscle, Planner } from '../types.ts';

export interface PerformedSet {
  day: string;
  workoutId: string;
  itemId: string;
  setId: string;
  exerciseId: string;
  number: number; // its place among the sets of the exercise, from 1
  reps: number;
  loadKg: number | null; // null: not written down
  // Nobody has said what the weight means, so the set is counted and not compared.
  isUnclear: boolean;
  muscle: Muscle | null; // the main group of today, null: not said
}

export interface DayRange {
  from: string;
  to: string; // inclusive
}

const isWithin = ({ from, to }: DayRange, day: string) =>
  day >= from && day <= to;

// The earlier day first. Of one day, the workout that was added earlier.
export function performedSets(
  planner: Planner,
  range?: DayRange,
): PerformedSet[] {
  return planner.workouts
    .filter(({ done, date }) => done && (!range || isWithin(range, date)))
    .sort((a, b) => a.date.localeCompare(b.date))
    .flatMap(({ id: workoutId, date: day, items }) =>
      items.flatMap((item) => {
        const { id: itemId, exerciseId } = item;
        const muscle = findExercise(planner, exerciseId)?.muscle ?? null;
        const done = new Set(doneSets(item));
        return item.sets.flatMap((set, i): PerformedSet[] =>
          done.has(set)
            ? [
                {
                  day,
                  workoutId,
                  itemId,
                  setId: set.id,
                  exerciseId,
                  number: i + 1,
                  reps: set.reps ?? 0,
                  loadKg: set.loadKg,
                  isUnclear: item.loadUnclear ?? false,
                  muscle,
                },
              ]
            : [],
        );
      }),
    );
}

/* What an exercise is compared by */

export const GYM_METRICS = [
  ['reps', 'Reps'],
  ['load', 'Load'],
  ['volume', 'Volume'],
] as const;
export type GymMetric = (typeof GYM_METRICS)[number][0];

// The first result is where it starts from, and as much as before is no record.
export type ResultMark = 'first' | 'record' | 'repeat' | 'below';

export interface GymResult {
  day: string;
  workoutId: string;
  value: number;
  sets: PerformedSet[]; // the best set, or all that make the volume
  mark: ResultMark;
  best: number | null; // the most on the days before, null: there was nothing
}

const isKnown = ({ isUnclear, loadKg }: PerformedSet) =>
  !isUnclear && loadKg !== null;

// The best of one workout. Of two sets with as many reps the heavier one is better, of
// two with as much weight the longer one.
function bestOf(sets: PerformedSet[], metric: GymMetric) {
  if (metric === 'volume') {
    const known = sets.filter(isKnown);
    return known.length > 0 ? { value: volumeOf(known), sets: known } : null;
  }
  const load = ({ loadKg }: PerformedSet) => loadKg ?? 0;
  const [best] = sets
    .filter(metric === 'load' ? isKnown : (set) => !set.isUnclear)
    .sort((a, b) =>
      metric === 'load'
        ? load(b) - load(a) || b.reps - a.reps
        : b.reps - a.reps || load(b) - load(a),
    );
  return best
    ? { value: metric === 'load' ? load(best) : best.reps, sets: [best] }
    : null;
}

// One result for a workout, the earliest first. `sets` are of one exercise and in the
// order of performedSets(). A workout has no hour, so it is compared with the days
// before it, and only the best one of a day can be a record. Nothing of this is stored:
// a corrected or imported workout changes all that came after it.
export function resultsOf(
  sets: PerformedSet[],
  metric: GymMetric,
): GymResult[] {
  const days = new Map<string, Map<string, PerformedSet[]>>();
  for (const set of sets) {
    const workouts = days.get(set.day) ?? new Map<string, PerformedSet[]>();
    days.set(set.day, workouts);
    const own = workouts.get(set.workoutId);
    if (own) own.push(set);
    else workouts.set(set.workoutId, [set]);
  }
  let best: number | null = null;
  const results: GymResult[] = [];
  for (const [day, workouts] of days) {
    const found = [...workouts].flatMap(([workoutId, own]) => {
      const top = bestOf(own, metric);
      return top ? [{ day, workoutId, ...top }] : [];
    });
    if (found.length === 0) continue;
    const before: number | null = best;
    const most = Math.max(...found.map(({ value }) => value));
    const after = Math.max(before ?? most, most);
    const top = found.find(({ value }) => value === most);
    for (const result of found)
      results.push({
        ...result,
        best: before,
        mark:
          result === top && (before === null || most > before)
            ? before === null
              ? 'first'
              : 'record'
            : result.value === after
              ? 'repeat'
              : 'below',
      });
    best = after;
  }
  return results;
}

// The best result of the days, the earliest of equal ones: that is when it was reached.
export function bestIn(
  results: GymResult[],
  range?: DayRange,
): GymResult | undefined {
  let best: GymResult | undefined;
  for (const result of results)
    if (!range || isWithin(range, result.day))
      if (!best || result.value > best.value) best = result;
  return best;
}

export function setsByExercise(
  sets: PerformedSet[],
): Map<string, PerformedSet[]> {
  const lists = new Map<string, PerformedSet[]>();
  for (const set of sets) {
    const list = lists.get(set.exerciseId);
    if (list) list.push(set);
    else lists.set(set.exerciseId, [set]);
  }
  return lists;
}

/* Totals */

export interface GymTotals {
  days: number; // two workouts of one day are one
  workouts: number;
  sets: number;
  reps: number;
  weighed: number; // sets that the volume is made of
  volumeKg: number | null; // null: no set has a weight that can be compared
}

// A finished workout without a set still counts as one, as in the journal.
export function gymTotals(planner: Planner, range: DayRange): GymTotals {
  const workouts = planner.workouts.filter(
    ({ done, date }) => done && isWithin(range, date),
  );
  const sets = performedSets(planner, range);
  const known = sets.filter(isKnown);
  return {
    days: new Set(workouts.map(({ date }) => date)).size,
    workouts: new Set(workouts.map(({ id }) => id)).size,
    sets: sets.length,
    reps: sets.reduce((sum, set) => sum + set.reps, 0),
    weighed: known.length,
    volumeKg: known.length > 0 ? volumeOf(known) : null,
  };
}
