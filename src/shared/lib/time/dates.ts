import { pad2 } from './clock.ts';
import { formatsStore } from './formats.ts';

// A date in the planner is the user's local day as a YYYY-MM-DD string.
// No toISOString() here: it converts to UTC, so the day shifts in the evening or at night.
// The day of a moment, such as now, comes from toDay() in moments.ts.

// The day in the fields of a Date, for counting in the calendar
export const toLocalDay = (d: Date) =>
  `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}`;

export function fromDay(day: string): Date {
  const [y = 0, m = 1, d = 1] = day.split('-').map(Number);
  return new Date(y, m - 1, d);
}

// The first day a period can be chosen from
export const EARLIEST = '2000-01-01';

export const isDay = (value: string | null): value is string =>
  value !== null &&
  /^\d{4}-\d{2}-\d{2}$/.test(value) &&
  toLocalDay(fromDay(value)) === value;

export function addDays(day: string, n: number): string {
  const d = fromDay(day);
  d.setDate(d.getDate() + n);
  return toLocalDay(d);
}

export const daysBetween = (from: string, to: string) =>
  Math.round((fromDay(to).getTime() - fromDay(from).getTime()) / 864e5);

// Every day of a period, the last one too
export const eachDay = ({ from, to }: { from: string; to: string }) =>
  Array.from({ length: Math.max(0, daysBetween(from, to) + 1) }, (_, i) =>
    addDays(from, i),
  );

// 1 = Monday, 7 = Sunday
export const weekdayOf = (day: string) => ((fromDay(day).getDay() + 6) % 7) + 1;

export const mondayOf = (day: string) => addDays(day, 1 - weekdayOf(day));

export const weekOf = (day: string) =>
  Array.from({ length: 7 }, (_, i) => addDays(mondayOf(day), i));

const WEEKDAYS = [
  'Monday',
  'Tuesday',
  'Wednesday',
  'Thursday',
  'Friday',
  'Saturday',
  'Sunday',
];

export const WEEKDAY_LABELS = WEEKDAYS.map((name) => name.slice(0, 3));

export const weekdayName = (day: string) => WEEKDAYS[weekdayOf(day) - 1] ?? '';
export const weekdayShort = (day: string) =>
  WEEKDAY_LABELS[weekdayOf(day) - 1] ?? '';

export const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
];

export const monthName = (day: string) =>
  MONTH_NAMES[fromDay(day).getMonth()] ?? '';

// “December 2026”
export const monthTitle = (day: string) =>
  `${monthName(day)} ${day.slice(0, 4)}`;

// First day of the month, `offset` months away
export function monthStart(day: string, offset = 0): string {
  const d = fromDay(day);
  return toLocalDay(new Date(d.getFullYear(), d.getMonth() + offset, 1));
}

// The given date in the month of `day`, or its last day if the month is shorter
export function dateInMonth(day: string, date: number): string {
  const d = fromDay(day);
  const last = new Date(d.getFullYear(), d.getMonth() + 1, 0).getDate();
  return toLocalDay(
    new Date(d.getFullYear(), d.getMonth(), Math.min(date, last)),
  );
}

// All weeks that touch the month, Monday to Sunday
export function monthWeeks(day: string): string[][] {
  const weeks: string[][] = [];
  const next = monthStart(day, 1);
  for (let d = weekOf(monthStart(day))[0]; d && d < next; d = addDays(d, 7))
    weeks.push(weekOf(d));
  return weeks;
}

const isDayFirst = () => formatsStore.get().date === 'day';

// “24 December” or “December 24”
export function dayAndMonth(day: string): string {
  const date = fromDay(day).getDate();
  return isDayFirst()
    ? `${date} ${monthName(day)}`
    : `${monthName(day)} ${date}`;
}

// “24 Dec” or “Dec 24”
export function dayAndMonthShort(day: string): string {
  const date = fromDay(day).getDate();
  const month = monthName(day).slice(0, 3);
  return isDayFirst() ? `${date} ${month}` : `${month} ${date}`;
}

// “24 December 2026” or “December 24, 2026”
export const fullDate = (day: string) =>
  `${dayAndMonth(day)}${isDayFirst() ? '' : ','} ${day.slice(0, 4)}`;

// “24 Dec 2026” or “Dec 24, 2026”
export const fullDateShort = (day: string) =>
  `${dayAndMonthShort(day)}${isDayFirst() ? '' : ','} ${day.slice(0, 4)}`;

// “Thu, 24 December”
export const shortDate = (day: string) =>
  `${weekdayShort(day)}, ${dayAndMonth(day)}`;

// “Thursday, 24 December”
export const longDate = (day: string) =>
  `${weekdayName(day)}, ${dayAndMonth(day)}`;

// “21–27 December” or “December 21–27”, “28 December – 3 January”. With `dayAndMonthShort`
// as the name of a day it takes less room.
export function weekLabel(day: string, name = dayAndMonth): string {
  const from = mondayOf(day);
  const to = addDays(from, 6);
  if (from.slice(0, 7) !== to.slice(0, 7)) return `${name(from)} – ${name(to)}`;
  return isDayFirst()
    ? `${fromDay(from).getDate()}–${name(to)}`
    : `${name(from)}–${fromDay(to).getDate()}`;
}

// ISO week: the first one of a year holds its first Thursday
export function weekNumber(day: string): number {
  const thursday = addDays(mondayOf(day), 3);
  const newYear = `${thursday.slice(0, 4)}-01-01`;
  return Math.floor(daysBetween(newYear, thursday) / 7) + 1;
}
