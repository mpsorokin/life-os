// What the page shows is kept in its address, so Back returns to the same period,
// filters and opened list.
import {
  DIRECTION_IDS,
  GYM_METRICS,
  type Direction,
  type GymMetric,
} from '@/entities/planner/index.ts';
import { addDays, isDay } from '@/shared/lib/index.ts';
import { PERIODS, type PeriodKind, type Range } from './period.ts';

export const GROUPS = [
  ['productivity', 'Productivity'],
  ['time', 'Time'],
  ['goals', 'Goals'],
  ['lifestyle', 'Lifestyle'],
] as const;
export type Group = (typeof GROUPS)[number][0];

export interface Query {
  period: PeriodKind;
  day: string;
  own: Range;
  project: string | null;
  dir: Direction | null;
  group: Group;
  metric: GymMetric; // what exercises are compared by
  show: string | null; // the opened list of entries
}

const known = <T extends string>(list: readonly T[], value: string | null) =>
  list.find((item) => item === value);

export function readQuery(params: URLSearchParams, today: string): Query {
  const asked = params.get('day');
  const day = isDay(asked) ? asked : today;
  const from = params.get('from');
  const to = params.get('to');
  const own =
    isDay(from) && isDay(to) && from <= to
      ? { from, to }
      : { from: addDays(day, -6), to: day };
  return {
    period:
      known(
        PERIODS.map(([id]) => id),
        params.get('period'),
      ) ?? '7',
    day,
    own,
    project: params.get('project'),
    dir: known(DIRECTION_IDS, params.get('dir')) ?? null,
    group:
      known(
        GROUPS.map(([id]) => id),
        params.get('group'),
      ) ?? 'productivity',
    metric:
      known(
        GYM_METRICS.map(([id]) => id),
        params.get('metric'),
      ) ?? 'reps',
    show: params.get('show'),
  };
}
