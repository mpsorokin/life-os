// The period of a report and the one it is compared with. Days ahead never count,
// so an unfinished week stands next to the same days of the week before.
import {
  addDays,
  dayAndMonth,
  dayAndMonthShort,
  daysBetween,
  fullDate,
  mondayOf,
  monthName,
  monthStart,
} from '@/shared/lib/index.ts';

export const PERIODS = [
  ['7', '7 days'],
  ['30', '30 days'],
  ['90', '90 days'],
  ['week', 'Week'],
  ['month', 'Month'],
  ['year', 'Year'],
  ['custom', 'Own dates'],
] as const;
export type PeriodKind = (typeof PERIODS)[number][0];

export interface Range {
  from: string;
  to: string; // inclusive
}

export interface Period extends Range {
  kind: PeriodKind;
  end: string; // the last day of the whole period, `to` is never after today
  ahead: boolean; // it has not begun yet
  before: Range; // as many days to compare with
}

export const daysIn = ({ from, to }: Range) =>
  Math.max(0, daysBetween(from, to) + 1);

export const isIn = ({ from, to }: Range, day: string) =>
  day >= from && day <= to;

export const eachDay = (range: Range) =>
  Array.from({ length: daysIn(range) }, (_, i) => addDays(range.from, i));

const yearStart = (day: string, offset = 0) =>
  `${Number(day.slice(0, 4)) + offset}-01-01`;

function wholeOf(kind: PeriodKind, day: string, own: Range): Range {
  switch (kind) {
    case 'week':
      return { from: mondayOf(day), to: addDays(mondayOf(day), 6) };
    case 'month':
      return { from: monthStart(day), to: addDays(monthStart(day, 1), -1) };
    case 'year':
      return { from: yearStart(day), to: `${day.slice(0, 4)}-12-31` };
    case 'custom':
      return own;
    default:
      return { from: addDays(day, 1 - Number(kind)), to: day };
  }
}

// `day` is any day of a week, a month or a year, and the last one of 7, 30 or 90
// days. `own` are the dates chosen by hand.
export function periodOf(
  kind: PeriodKind,
  day: string,
  today: string,
  own: Range,
): Period {
  const isRolling = kind === '7' || kind === '30' || kind === '90';
  const { from, to: end } = wholeOf(
    kind,
    isRolling && day > today ? today : day,
    own,
  );
  const to = end < today ? end : today;
  const length = daysIn({ from, to });
  const justBefore = { from: addDays(from, -length), to: addDays(from, -1) };
  // The same first days of the unit before, unless it is shorter than that
  const start =
    to === end || isRolling || kind === 'custom'
      ? justBefore.from
      : kind === 'week'
        ? addDays(from, -7)
        : kind === 'month'
          ? monthStart(from, -1)
          : yearStart(from, -1);
  const same = { from: start, to: addDays(start, length - 1) };
  return {
    kind,
    from,
    to,
    end,
    ahead: from > today,
    before: same.to < from ? same : justBefore,
  };
}

// The day to open the next or the previous period of the same kind with
export function shifted(period: Period, by: 1 | -1): Range & { day: string } {
  const { kind, from, end } = period;
  const length = daysIn({ from, to: end });
  const move = {
    from: addDays(from, by * length),
    to: addDays(end, by * length),
  };
  const day =
    kind === 'month'
      ? monthStart(from, by)
      : kind === 'year'
        ? yearStart(from, by)
        : kind === 'week'
          ? move.from
          : move.to;
  return { ...move, day };
}

// “21–27 December 2026” would hide the month of the start, so both are named.
export const rangeLabel = ({ from, to }: Range) =>
  from === to
    ? fullDate(from)
    : from.slice(0, 4) === to.slice(0, 4)
      ? `${dayAndMonth(from)} – ${fullDate(to)}`
      : `${fullDate(from)} – ${fullDate(to)}`;

export interface Bucket extends Range {
  name: string; // under the chart
  title: string; // in full
}

// Days, weeks or months of the period, so that a chart has at most 31 columns. Without
// `byDay` a short period is cut into weeks too.
export function bucketsOf(range: Range, byDay = true): Bucket[] {
  const length = daysIn(range);
  if (byDay && length <= 31)
    return eachDay(range).map((day) => ({
      from: day,
      to: day,
      name: dayAndMonthShort(day),
      title: fullDate(day),
    }));
  const monthly = length > 31 * 7;
  const buckets: Bucket[] = [];
  for (let from = range.from; from <= range.to;) {
    const last = monthly
      ? addDays(monthStart(from, 1), -1)
      : addDays(mondayOf(from), 6);
    const to = last < range.to ? last : range.to;
    buckets.push({
      from,
      to,
      name: monthly ? monthName(from).slice(0, 3) : dayAndMonthShort(from),
      title: rangeLabel({ from, to }),
    });
    from = addDays(to, 1);
  }
  return buckets;
}
