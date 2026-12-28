// Tracked time. One entry runs at a time: it has no end yet.
import {
  addDays,
  groupBy,
  momentAt,
  toDay,
  toMinutes,
  upsert,
} from '@/shared/lib/index.ts';
import { DEFAULT_CURRENCY, findProject } from './projects.ts';
import { lengthLabel } from '../tasks/schedule.ts';
import type { Currency, Planner, TimeEntry } from '../types.ts';

export const runningEntry = (planner: Planner) =>
  planner.time.find((entry) => entry.end === null);

// Whole minutes, so that the rows of a report add up to its total
export const entryMinutes = ({ start, end }: TimeEntry) =>
  end === null ? 0 : Math.max(0, Math.round((end - start) / 60_000));

export const sumMinutes = (entries: TimeEntry[]) =>
  entries.reduce((sum, entry) => sum + entryMinutes(entry), 0);

export const saveEntry = (planner: Planner, entry: TimeEntry): Planner => ({
  ...planner,
  time: upsert(planner.time, entry),
});

export const removeEntry = (planner: Planner, id: string): Planner => ({
  ...planner,
  time: planner.time.filter((entry) => entry.id !== id),
});

export const stopEntry = (planner: Planner, now: number): Planner => ({
  ...planner,
  time: planner.time.map((entry) =>
    entry.end === null ? { ...entry, end: Math.max(now, entry.start) } : entry,
  ),
});

// Starting a new entry stops the one that runs.
export const startEntry = (
  planner: Planner,
  entry: Pick<TimeEntry, 'id' | 'project' | 'note' | 'task'>,
  now: number,
): Planner =>
  saveEntry(stopEntry(planner, now), {
    ...entry,
    date: toDay(now),
    start: now,
    end: null,
  });

// All time spent on a task, newest first
export const entriesOf = (planner: Planner, task: string) =>
  planner.time
    .filter((entry) => entry.task === task)
    .sort((a, b) => b.start - a.start);

// The part of an entry that falls on a day, in minutes from midnight.
// `now` is the end of an entry that still runs.
export function daySpan(entry: TimeEntry, day: string, now: number) {
  const midnight = momentAt(day, 0);
  const end = Math.max(entry.end ?? now, entry.start);
  if (entry.start >= momentAt(addDays(day, 1), 0)) return null;
  if (end <= midnight && entry.start < midnight) return null;
  const minute = (moment: number) =>
    Math.min(Math.max(Math.round((moment - midnight) / 60_000), 0), 24 * 60);
  return { start: minute(entry.start), end: minute(end) };
}

// Finished entries of a period, newest first
export const entriesBetween = (planner: Planner, from: string, to: string) =>
  planner.time
    .filter((e) => e.end !== null && e.date >= from && e.date <= to)
    .sort((a, b) => b.start - a.start);

// A local day and HH:MM → a moment
export const momentOf = (day: string, time: string): number =>
  momentAt(day, toMinutes(time));

// An end earlier than the start means the next day.
export function spanFrom(day: string, from: string, to: string) {
  const start = momentOf(day, from);
  const end = momentOf(day, to);
  return end >= start
    ? { start, end }
    : { start, end: momentOf(addDays(day, 1), to) };
}

/* Money is counted in cents. */

export const hoursOf = (minutes: number) =>
  Math.round((minutes / 60) * 100) / 100;

export const amountOf = (quantity: number, price: number) =>
  Math.round(quantity * price);

// What tracked time costs. It goes by the minutes and never by rounded hours, so that a
// report and an invoice come to the same.
export const amountFor = (minutes: number, rate: number) =>
  Math.round((minutes * rate) / 60);

// “1.5 h”, or “10 min” where hundredths of an hour would not be exact
export const hoursLabel = (minutes: number) =>
  Math.round(hoursOf(minutes) * 6000) === minutes * 100
    ? `${hoursOf(minutes).toLocaleString('en')} h`
    : lengthLabel(minutes);

export const money = (cents: number, currency: Currency) =>
  new Intl.NumberFormat('en', {
    style: 'currency',
    currency,
    currencyDisplay: 'narrowSymbol', // $, not US$
    minimumFractionDigits: cents % 100 === 0 ? 0 : 2,
  }).format(cents / 100);

export interface ReportRow {
  project: string | null;
  minutes: number;
  amount: number | null; // null: the project has no rate
  currency: Currency;
}

// Time and money per project, the longest first
export function reportOf(planner: Planner, entries: TimeEntry[]): ReportRow[] {
  const groups = groupBy(
    entries,
    (entry) => findProject(planner, entry.project)?.id ?? null,
  );
  return [...groups]
    .map(([id, list]) => {
      const project = findProject(planner, id);
      const minutes = sumMinutes(list);
      return {
        project: id,
        minutes,
        amount: project?.rate ? amountFor(minutes, project.rate) : null,
        currency: project?.currency ?? DEFAULT_CURRENCY,
      };
    })
    .sort((a, b) => b.minutes - a.minutes);
}

// “$1,200 + €300”: different currencies are never added up.
export function moneyTotal(
  rows: { amount: number | null; currency: Currency }[],
) {
  const sums = new Map<Currency, number>();
  for (const { amount, currency } of rows)
    if (amount) sums.set(currency, (sums.get(currency) ?? 0) + amount);
  return [...sums].map(([currency, sum]) => money(sum, currency)).join(' + ');
}
