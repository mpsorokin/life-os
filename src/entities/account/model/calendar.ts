// How the planner shows days and hours. The defaults are what it did before
// there were settings.
import { PATHS } from '@/shared/config/index.ts';
import {
  isBoolean,
  isTime,
  oneOf,
  readFields,
  storedValue,
  toMinutes,
  weekdayOf,
} from '@/shared/lib/index.ts';

export type PlannerView = 'days' | 'hours' | 'month' | 'year';

export interface CalendarSettings {
  view: PlannerView; // what the Planner section opens with
  shownFrom: number; // the hours of a day on the screen, in minutes
  shownTo: number;
  taskMinutes: number; // the length of a new task
  step: number; // of dragging, in minutes
  work: boolean; // tell the working hours from the rest
  workDays: number[]; // 1 = Monday
  workFrom: string; // HH:MM
  workTo: string;
  breakFrom: string; // '' if there is no break
  breakTo: string;
  weekends: boolean;
  weekNumbers: boolean;
  overlaps: boolean;
  completed: boolean;
}

export const DEFAULT_CALENDAR: CalendarSettings = {
  view: 'days',
  shownFrom: 7 * 60,
  shownTo: 23 * 60,
  taskMinutes: 60,
  step: 15,
  work: false,
  workDays: [1, 2, 3, 4, 5],
  workFrom: '09:00',
  workTo: '18:00',
  breakFrom: '',
  breakTo: '',
  weekends: true,
  weekNumbers: false,
  overlaps: true,
  completed: true,
};

export const TASK_MINUTES = [15, 30, 45, 60, 90, 120];
export const STEPS = [5, 10, 15, 30];

const NOON = 12 * 60;
const isHour = (from: number, to: number) => (value: unknown) =>
  typeof value === 'number' && value % 60 === 0 && value >= from && value <= to;

export const readCalendar = (raw: unknown): CalendarSettings =>
  readFields(raw, DEFAULT_CALENDAR, {
    view: oneOf('days', 'hours', 'month', 'year'),
    shownFrom: isHour(0, NOON),
    shownTo: isHour(NOON + 60, 24 * 60),
    taskMinutes: oneOf(...TASK_MINUTES),
    step: oneOf(...STEPS),
    work: isBoolean,
    workDays: (value) =>
      Array.isArray(value) && value.every(oneOf(1, 2, 3, 4, 5, 6, 7)),
    workFrom: isTime,
    workTo: isTime,
    breakFrom: (value) => value === '' || isTime(value),
    breakTo: (value) => value === '' || isTime(value),
    weekends: isBoolean,
    weekNumbers: isBoolean,
    overlaps: isBoolean,
    completed: isBoolean,
  });

export const calendarStore = storedValue('calendar', readCalendar);

// What is wrong with the hours, or null
export function hoursError(calendar: CalendarSettings): string | null {
  const { work, workFrom, workTo, breakFrom, breakTo } = calendar;
  if (!work) return null;
  if (!workFrom || !workTo || workFrom >= workTo)
    return 'The working day has to end after it starts.';
  if (!breakFrom && !breakTo) return null;
  if (!breakFrom || !breakTo) return 'Set both ends of the break or neither.';
  return breakFrom < breakTo && breakFrom >= workFrom && breakTo <= workTo
    ? null
    : 'The break has to be inside the working day.';
}

const DAY_LIMIT = 8 * 60;

// How many minutes of tasks a day holds: the working day without the break, if
// there is one in the settings
export function dayLimit(calendar: CalendarSettings): number {
  const { work, workFrom, workTo, breakFrom, breakTo } = calendar;
  if (!work || hoursError(calendar)) return DAY_LIMIT;
  const rest = breakFrom ? toMinutes(breakTo) - toMinutes(breakFrom) : 0;
  return toMinutes(workTo) - toMinutes(workFrom) - rest;
}

// The parts of a day outside working hours, in minutes from midnight
export function offHours(
  calendar: CalendarSettings,
  day: string,
): { start: number; end: number }[] {
  const { work, workDays, workFrom, workTo, breakFrom, breakTo } = calendar;
  if (!work || hoursError(calendar)) return [];
  if (!workDays.includes(weekdayOf(day))) return [{ start: 0, end: 24 * 60 }];
  return [
    { start: 0, end: toMinutes(workFrom) },
    ...(breakFrom
      ? [{ start: toMinutes(breakFrom), end: toMinutes(breakTo) }]
      : []),
    { start: toMinutes(workTo), end: 24 * 60 },
  ];
}

// Without weekends in the settings, a weekend day stays only while `needed`:
// nothing planned disappears from the screen.
export const shownDays = (
  days: string[],
  { weekends }: CalendarSettings,
  needed: (day: string) => boolean,
) => days.filter((day) => weekends || weekdayOf(day) < 6 || needed(day));

export const viewPath = (view: PlannerView) =>
  view === 'days' ? PATHS.planner : PATHS[view];
