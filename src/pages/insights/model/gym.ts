// Workouts of a period next to the one before: visits, exercises, records and groups.
// What counts and how it is compared is decided in growth/performed.ts.
import {
  bestIn,
  exerciseName,
  gymTotals,
  performedSets,
  resultsOf,
  setsByExercise,
  type GymMetric,
  type GymResult,
  type GymTotals,
  type Muscle,
  type PerformedSet,
  type Planner,
} from '@/entities/planner/index.ts';
import { daysBetween, eachDay, mondayOf } from '@/shared/lib/index.ts';
import { bucketsOf, isIn, type Period, type Range } from './period.ts';

/* Exercises */

export interface ExerciseRow {
  id: string;
  name: string;
  now: GymResult | null; // null: it was done, but nothing can be compared this way
  before: GymResult | null;
  reps: GymResult | null; // what to say instead
  records: GymResult[]; // of the period, the earliest first
}

export interface GymReport {
  now: GymTotals;
  before: GymTotals | null; // null: no workouts, so there is nothing to compare with
  exercises: ExerciseRow[]; // by the alphabet
  muscles: MuscleRow[];
}

export interface MuscleRow {
  muscle: Muscle | null; // null: the exercise has no group, always the last one
  now: number; // sets
  before: number;
}

function muscleRows(sets: PerformedSet[], { before, ...now }: Period) {
  const rows = new Map<Muscle | null, MuscleRow>();
  for (const { day, muscle } of sets) {
    const isNow = isIn(now, day);
    if (!isNow && !isIn(before, day)) continue;
    const row = rows.get(muscle) ?? { muscle, now: 0, before: 0 };
    rows.set(muscle, row);
    if (isNow) row.now++;
    else row.before++;
  }
  return [...rows.values()].sort(
    (a, b) =>
      Number(a.muscle === null) - Number(b.muscle === null) ||
      b.now - a.now ||
      b.before - a.before,
  );
}

// The whole past up to the end of the period is gone through once: a record is one only
// next to all that was before it.
export function gymReport(
  planner: Planner,
  period: Period,
  metric: GymMetric,
): GymReport {
  const sets = performedSets(planner, { from: '', to: period.to });
  const names = new Map(
    planner.workouts
      .flatMap(({ items }) => items)
      .map((item) => [item.exerciseId, exerciseName(planner, item)]),
  );
  const exercises = [...setsByExercise(sets)]
    .filter(([, own]) => own.some(({ day }) => isIn(period, day)))
    .map(([id, own]): ExerciseRow => {
      const results = resultsOf(own, metric);
      return {
        id,
        name: names.get(id) ?? id,
        now: bestIn(results, period) ?? null,
        before: bestIn(results, period.before) ?? null,
        reps: bestIn(resultsOf(own, 'reps'), period) ?? null,
        records: results.filter(
          ({ day, mark }) => mark === 'record' && isIn(period, day),
        ),
      };
    })
    .sort((a, b) => a.name.localeCompare(b.name));
  const before = gymTotals(planner, period.before);
  return {
    now: gymTotals(planner, period),
    before: before.workouts > 0 ? before : null,
    exercises,
    muscles: muscleRows(sets, period),
  };
}

/* Visits */

export interface Visit {
  day: string;
  workouts: number;
}

export interface Visits {
  name: string | null; // a year, if there are several
  days: Visit[];
}

const MOST_WEEKS = 54; // a whole year touches as many

const weeksIn = ({ from, to }: Range) =>
  daysBetween(mondayOf(from), mondayOf(to)) / 7 + 1;

const countByDay = ({ workouts }: Planner) => {
  const counts = new Map<string, number>();
  for (const { done, date } of workouts)
    if (done) counts.set(date, (counts.get(date) ?? 0) + 1);
  return counts;
};

// The days of the period, a long one by years. The years before the first workout are
// left out.
export function visitsOf(planner: Planner, { from, to }: Range): Visits[] {
  const counts = countByDay(planner);
  const daysOf = (range: Range) =>
    eachDay(range).map((day) => ({ day, workouts: counts.get(day) ?? 0 }));
  if (weeksIn({ from, to }) <= MOST_WEEKS)
    return [{ name: null, days: daysOf({ from, to }) }];
  const first = [...counts.keys()].reduce(
    (min, day) => (day >= from && day < min ? day : min),
    to,
  );
  const years: Visits[] = [];
  for (
    let year = Number(first.slice(0, 4));
    `${year}` <= to.slice(0, 4);
    year++
  ) {
    const start = `${year}-01-01`;
    const end = `${year}-12-31`;
    years.push({
      name: String(year),
      days: daysOf({
        from: start > from ? start : from,
        to: end < to ? end : to,
      }),
    });
  }
  return years;
}

export interface VisitRow {
  title: string;
  days: number;
  workouts: number;
}

// The same by weeks or months, the latest first
export function visitRows(planner: Planner, range: Range): VisitRow[] {
  const visits = [...countByDay(planner)];
  return bucketsOf(range, false)
    .map((bucket) => {
      const own = visits.filter(([day]) => isIn(bucket, day));
      return {
        title: bucket.title,
        days: own.length,
        workouts: own.reduce((sum, [, count]) => sum + count, 0),
      };
    })
    .reverse();
}
