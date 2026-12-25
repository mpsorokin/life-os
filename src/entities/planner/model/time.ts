// Tracked time. One entry runs at a time: it has no end yet.
import { addDays, fromDay, groupBy, toDay } from '@/shared/lib/index.ts';
import { findProject } from './projects.ts';
import { upsert } from './planner.ts';
import type { Currency, Planner, TimeEntry } from './types.ts';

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
    date: toDay(new Date(now)),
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
  const midnight = fromDay(day).getTime();
  const end = Math.max(entry.end ?? now, entry.start);
  if (entry.start >= fromDay(addDays(day, 1)).getTime()) return null;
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
export function momentOf(day: string, time: string): number {
  const [hours = 0, minutes = 0] = time.split(':').map(Number);
  return fromDay(day).setHours(hours, minutes, 0, 0);
}

export const clockOf = (moment: number) => {
  const d = new Date(moment);
  return [d.getHours(), d.getMinutes()]
    .map((n) => String(n).padStart(2, '0'))
    .join(':');
};

// An end earlier than the start means the next day.
export function spanFrom(day: string, from: string, to: string) {
  const start = momentOf(day, from);
  const end = momentOf(day, to);
  if (end >= start) return { start, end };
  const next = new Date(end);
  next.setDate(next.getDate() + 1);
  return { start, end: next.getTime() };
}

/* Money is counted in cents. */

export const hoursOf = (minutes: number) =>
  Math.round((minutes / 60) * 100) / 100;

export const amountOf = (quantity: number, price: number) =>
  Math.round(quantity * price);

export const money = (cents: number, currency: Currency) =>
  new Intl.NumberFormat('ru-RU', {
    style: 'currency',
    currency,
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
        amount: project?.rate ? amountOf(hoursOf(minutes), project.rate) : null,
        currency: project?.currency ?? 'RUB',
      };
    })
    .sort((a, b) => b.minutes - a.minutes);
}

// «12 000 ₽ + 300 €»: different currencies are never added up.
export function moneyTotal(
  rows: { amount: number | null; currency: Currency }[],
) {
  const sums = new Map<Currency, number>();
  for (const { amount, currency } of rows)
    if (amount) sums.set(currency, (sums.get(currency) ?? 0) + amount);
  return [...sums].map(([currency, sum]) => money(sum, currency)).join(' + ');
}
