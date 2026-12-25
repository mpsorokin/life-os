// How the planner shows days and hours. The defaults are what it did before
// there were settings.
import { PATHS } from '@/shared/config/index.ts';
import {
  isBoolean,
  DAY,
  isTime,
  mergeSpans,
  oneOf,
  readFields,
  storedValue,
  toMinutes,
  weekdayOf,
  withoutSpans,
  type Span,
} from '@/shared/lib/index.ts';

export type PlannerView = 'days' | 'hours' | 'month' | 'year';

export interface CalendarSettings {
  view: PlannerView; // what the Planner section opens with
  shownFrom: number; // the hours of a day on the screen, in minutes
  shownTo: number; // past 24 hours: the night after the day
  taskMinutes: number; // the length of a new task
  step: number; // of dragging, in minutes
  work: boolean; // tell the working hours from the rest
  workDays: number[]; // 1 = Monday
  workFrom: string; // HH:MM
  workTo: string;
  breakFrom: string; // '' if there is no break
  breakTo: string;
  planDays: number[]; // the days and the hours when anything may be planned
  planFrom: string;
  planTo: string; // not later than the start: on the next day
  buffer: number; // minutes to keep free around what is planned
  shortest: number; // minutes, a shorter window is not offered
  load: boolean; // show how full the days are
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
  planDays: [1, 2, 3, 4, 5, 6, 7],
  planFrom: '08:00',
  planTo: '22:00',
  buffer: 0,
  shortest: 15,
  load: true,
  weekends: true,
  weekNumbers: false,
  overlaps: true,
  completed: true,
};

export const TASK_MINUTES = [15, 30, 45, 60, 90, 120];
export const STEPS = [5, 10, 15, 30];
export const BUFFERS = [0, 5, 10, 15, 30];
export const SHORTEST = [15, 30, 45, 60];
// The scale may go on into the night
export const LATEST_HOUR = 30;

const NOON = 12 * 60;
const areWeekdays = (value: unknown) =>
  Array.isArray(value) && value.every(oneOf(1, 2, 3, 4, 5, 6, 7));
const isHour = (from: number, to: number) => (value: unknown) =>
  typeof value === 'number' && value % 60 === 0 && value >= from && value <= to;

export const readCalendar = (raw: unknown): CalendarSettings =>
  readFields(raw, DEFAULT_CALENDAR, {
    view: oneOf('days', 'hours', 'month', 'year'),
    shownFrom: isHour(0, NOON),
    shownTo: isHour(NOON + 60, LATEST_HOUR * 60),
    taskMinutes: oneOf(...TASK_MINUTES),
    step: oneOf(...STEPS),
    work: isBoolean,
    workDays: areWeekdays,
    workFrom: isTime,
    workTo: isTime,
    breakFrom: (value) => value === '' || isTime(value),
    breakTo: (value) => value === '' || isTime(value),
    planDays: areWeekdays,
    planFrom: isTime,
    planTo: isTime,
    buffer: oneOf(...BUFFERS),
    shortest: oneOf(...SHORTEST),
    load: isBoolean,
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

export const planError = ({ planFrom, planTo }: CalendarSettings) =>
  planFrom && planTo && planFrom !== planTo
    ? null
    : 'Time for plans needs a start and an end that differ.';

export interface Available {
  all: Span[]; // minutes from midnight, may go on after the next one
  work: Span[] | null; // null: working hours are not used, or it is a day off
  personal: Span[];
}

// When something may be planned on a day. Sleep is what stays outside, and the
// break is nobody's. Working hours count even outside the time for plans.
export function availableOn(
  calendar: CalendarSettings,
  day: string,
): Available {
  const { planDays, planFrom, planTo, breakFrom, breakTo } = calendar;
  const weekday = weekdayOf(day);
  const start = toMinutes(planFrom);
  const end = toMinutes(planTo);
  const own = planDays.includes(weekday)
    ? [{ start, end: end > start ? end : end + DAY }]
    : [];
  if (
    !calendar.work ||
    hoursError(calendar) ||
    !calendar.workDays.includes(weekday)
  )
    return { all: own, work: null, personal: own };
  const hours = {
    start: toMinutes(calendar.workFrom),
    end: toMinutes(calendar.workTo),
  };
  const rest = breakFrom
    ? [{ start: toMinutes(breakFrom), end: toMinutes(breakTo) }]
    : [];
  const work = withoutSpans([hours], rest);
  const personal = withoutSpans(own, [hours]);
  return { all: mergeSpans([...work, ...personal]), work, personal };
}

const DAY_LIMIT = 8 * 60;

// How many minutes of tasks a day holds in the weekly review: the working day without the break, if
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
