// The journal as its address keeps it: Back returns to the same rows.
import {
  doneItems,
  lengthLabel,
  type JournalFilter,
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
  exercises: string[],
  today: string,
): JournalQuery {
  const name = params.get('name') ?? '';
  const exercise =
    exercises.find((other) => other === params.get('exercise')) ?? '';
  const days = PERIODS.find(([id]) => id === params.get('days'))?.[0] ?? '';
  const rows = Number(params.get('rows'));
  return {
    name,
    exercise,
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
