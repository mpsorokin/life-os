// The journal as its address keeps it: Back returns to the same rows.
import {
  doneItems,
  lengthLabel,
  nameKey,
  type JournalFilter,
  type NamedExercise,
  type Workout,
} from '@/entities/planner/index.ts';
import { addDays, counted } from '@/shared/lib/index.ts';
import { dashboardPeriod } from './dashboard.ts';

export const ROWS = 6; // and as many more with every "Show more"

export const PERIODS = [
  ['30', 'Last 30 days'],
  ['90', 'Last 90 days'],
  ['365', 'Last 365 days'],
] as const;
// The days of the chart above the journal: both change together.
export const OF_CHART = 'chart';

export interface JournalQuery extends JournalFilter {
  days: string; // one of PERIODS or OF_CHART, '' is all time
  rows: number;
  isFiltered: boolean;
}

// What cannot be read or is not there any more filters nothing.
export function readJournal(
  params: URLSearchParams,
  exercises: NamedExercise[],
  today: string,
): JournalQuery {
  const name = params.get('name') ?? '';
  const asked = params.get('exercise') ?? '';
  // Before 0.26 the address had the name.
  const exercise =
    exercises.find(({ id }) => id === asked) ??
    exercises.find((other) => nameKey(other.name) === nameKey(asked));
  const period = params.get('days');
  const days =
    period === OF_CHART
      ? OF_CHART
      : (PERIODS.find(([id]) => id === period)?.[0] ?? '');
  const { from, to } =
    days === OF_CHART
      ? dashboardPeriod(params, today).range
      : { from: days ? addDays(today, 1 - Number(days)) : null, to: null };
  const rows = Number(params.get('rows'));
  return {
    name,
    exercise: exercise?.id ?? '',
    days,
    from,
    to,
    rows: Number.isInteger(rows) && rows > ROWS ? rows : ROWS,
    isFiltered: Boolean(name.trim() || exercise || days),
  };
}

// The address of the journal with exactly the workouts that the chart has counted
export function chartJournal(kept: string): string {
  const params = new URLSearchParams(kept);
  for (const name of ['name', 'exercise', 'rows']) params.delete(name);
  params.set('days', OF_CHART);
  return params.toString();
}

// “3 exercises, 9 sets, 1 h 15 min”, only with the sets that were done
export const sizeLabel = (workout: Workout) =>
  [
    counted(workout.items.length, 'exercise'),
    counted(doneItems(workout).flatMap((item) => item.sets).length, 'set'),
    workout.minutes !== undefined && lengthLabel(workout.minutes),
  ]
    .filter(Boolean)
    .join(', ');
