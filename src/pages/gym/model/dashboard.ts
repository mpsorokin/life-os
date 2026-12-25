import {
  bestIn,
  gymTotals,
  pastExercises,
  performedSets,
  resultsOf,
  setsByExercise,
  weighings,
  type DayRange,
  type GymMetric,
  type Planner,
} from '@/entities/planner/index.ts';
import { addDays, bucketInterval, bucketsOf } from '@/shared/lib/index.ts';

// An archive can end years before today. All time spans the recorded dates,
// while rolling periods always end today.
export function dashboardPeriod(
  planner: Planner,
  today: string,
  requested: string | null,
) {
  const dates = [
    ...planner.workouts.filter((w) => w.done).map((w) => w.date),
    ...Object.keys(planner.weights),
  ]
    .filter((day) => day <= today)
    .sort();
  const years = [...new Set(dates.map((day) => day.slice(0, 4)))].reverse();
  const all = { from: dates[0] ?? today, to: dates.at(-1) ?? today };
  const defaultPeriod = { id: '', name: 'All time', range: all };
  const periods = [
    defaultPeriod,
    ...[30, 90].map((days) => ({
      id: String(days),
      name: `Last ${days} days`,
      range: { from: addDays(today, 1 - days), to: today },
    })),
    ...years.map((year) => ({
      id: year,
      name: year,
      range: {
        from: year + '-01-01',
        to: year === today.slice(0, 4) ? today : year + '-12-31',
      },
    })),
  ];
  return {
    periods,
    selected: periods.find((p) => p.id === requested) ?? defaultPeriod,
    hasHistory: dates.length > 0,
  };
}

export function trainingStats(planner: Planner, range: DayRange) {
  const totals = gymTotals(planner, range);
  const buckets = totals.workouts
    ? bucketsOf(range, false).map((bucket) => ({
        ...bucket,
        ...gymTotals(planner, bucket),
      }))
    : [];
  return {
    totals,
    buckets,
    interval: bucketInterval(range, false),
  };
}

export function exerciseStats(
  planner: Planner,
  range: DayRange,
  metric: GymMetric,
) {
  const names = new Map(
    pastExercises(planner).map(({ id, name }) => [id, name]),
  );
  return [...setsByExercise(performedSets(planner, range))]
    .map(([id, sets]) => {
      const results = resultsOf(sets, metric);
      const reps =
        !results.length && metric !== 'reps' ? resultsOf(sets, 'reps') : [];
      const series = results.length ? results : reps;
      const latestSet = sets.at(-1);
      return {
        id,
        name: names.get(id) ?? id,
        sessions: new Set(sets.map((set) => set.workoutId)).size,
        metric: reps.length ? ('reps' as const) : metric,
        series,
        unclear: sets.some((set) => set.isUnclear),
        lastLogged: latestSet?.isUnclear ? latestSet : undefined,
        last: series.at(-1),
        best: bestIn(series),
      };
    })
    .sort(
      (a, b) =>
        Number(!!b.best) - Number(!!a.best) ||
        b.sessions - a.sessions ||
        a.name.localeCompare(b.name),
    );
}

export function weightStats(planner: Planner, range: DayRange) {
  const entries = weighings(planner, range);
  return { entries, first: entries[0], last: entries.at(-1) };
}
