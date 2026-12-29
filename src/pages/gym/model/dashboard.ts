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
import {
  addDays,
  bucketInterval,
  bucketsOf,
  EARLIEST,
  fullDateShort,
  isDay,
} from '@/shared/lib/index.ts';

export const PERIODS = [
  ['', 'Last 90 days'],
  ['180', 'Last 180 days'],
  ['360', 'Last 360 days'],
  ['custom', 'Own dates'],
] as const;
const USUAL = 90;

// The period in the address. Dates that make no sense there are the usual period.
export function dashboardPeriod(params: URLSearchParams, today: string) {
  const asked = params.get('range') ?? '';
  const [from, to] = [params.get('from'), params.get('to')];
  if (
    asked === 'custom' &&
    isDay(from) &&
    isDay(to) &&
    EARLIEST <= from &&
    from <= to &&
    to <= today
  )
    return { id: asked, range: { from, to } };
  const id = PERIODS.find(([other]) => other === asked && other !== 'custom');
  const days = Number(id?.[0] || USUAL);
  return {
    id: id?.[0] ?? '',
    range: { from: addDays(today, 1 - days), to: today },
  };
}

// Both dates, above everything that is counted for the period
export const periodLabel = ({ from, to }: DayRange) =>
  from === to
    ? fullDateShort(from)
    : `${fullDateShort(from)} – ${fullDateShort(to)}`;

// From the first day with a finished workout or a weight to the last one. An archive can
// end years before today. Null: there is nothing yet.
export function recordedRange(
  planner: Planner,
  today: string,
): DayRange | null {
  const days = [
    ...planner.workouts.flatMap(({ done, date }) => (done ? date : [])),
    ...Object.keys(planner.weights),
  ]
    .filter((day) => day >= EARLIEST && day <= today)
    .sort();
  const [from] = days;
  const to = days.at(-1);
  return from && to ? { from, to } : null;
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
