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

export const ROWS = 6; // and as many more with every "Show more"

export const PERIODS = [
  ['30', 'Last 30 days'],
  ['90', 'Last 90 days'],
  ['365', 'Last 365 days'],
] as const;

export interface JournalQuery extends JournalFilter {
  days: string; // one of PERIODS, '' is all time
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
  const days = PERIODS.find(([id]) => id === params.get('days'))?.[0] ?? '';
  const rows = Number(params.get('rows'));
  return {
    name,
    exercise: exercise?.id ?? '',
    days,
    from: days ? addDays(today, 1 - Number(days)) : null,
    rows: Number.isInteger(rows) && rows > ROWS ? rows : ROWS,
    isFiltered: Boolean(name.trim() || exercise || days),
  };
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
