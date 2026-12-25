import {
  addDays,
  dayAndMonth,
  dayAndMonthShort,
  daysBetween,
  eachDay,
  fullDate,
  mondayOf,
  monthName,
  monthStart,
} from './dates.ts';

export interface Range {
  from: string;
  to: string; // inclusive
}

export const daysIn = ({ from, to }: Range) =>
  Math.max(0, daysBetween(from, to) + 1);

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

export function bucketInterval(range: Range, byDay = true) {
  const length = daysIn(range);
  if (byDay && length <= 31) return 'day';
  return length > 31 * 7 ? 'month' : 'week';
}

// Without daily detail a short period is cut into weeks too.
export function bucketsOf(range: Range, byDay = true): Bucket[] {
  const interval = bucketInterval(range, byDay);
  if (interval === 'day')
    return eachDay(range).map((day) => ({
      from: day,
      to: day,
      name: dayAndMonthShort(day),
      title: fullDate(day),
    }));
  const monthly = interval === 'month';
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
