// A number of a report with the entries it is made of
import { lengthLabel, type Task } from '@/entities/planner/index.ts';
import type { Range } from './period.ts';

export interface Row {
  id: string;
  day: string | null; // null: it has no known day
  title: string;
  note: string;
  to?: string; // the page to correct it on
  task?: Task; // opens in the dialog of a task
}

export interface Fact {
  id: string;
  name: string;
  value: string | null; // null: nothing to count from, which is not a zero
  none?: string; // what to say then
  about?: string;
  versus?: string; // next to the period before, comes after `about`
  formula: string;
  rows: Row[];
}

export const NO_DATA = 'Not enough data';

// How much of a period the history of changes covers
export type Coverage = 'all' | 'part' | 'none';

export const coverage = (since: string | null, { from, to }: Range): Coverage =>
  since === null || since > to ? 'none' : since <= from ? 'all' : 'part';

/* Numbers in words */

// “+2 h”, “−15 min”, “0 min”. The difference is taken before rounding.
export function signed(
  difference: number,
  label: (size: number) => string = String,
): string {
  const size = label(Math.abs(difference));
  if (size === label(0)) return size;
  return `${difference > 0 ? '+' : '−'}${size}`;
}

export const minutesLabel = (minutes: number) =>
  lengthLabel(Math.round(minutes));

export const oneDigit = (value: number) => String(Number(value.toFixed(1)));

export const pointsLabel = (share: number) => `${oneDigit(share * 100)} pp`;

// “+3, 12 before”
export function against(
  now: number | null,
  then: number | null,
  label: (value: number) => string = String,
  difference = label,
): string {
  if (then === null) return 'no data for the period before';
  if (now === null) return `${label(then)} before`;
  return `${signed(now - then, difference)}, ${label(then)} before`;
}
