// What the planner reminds of, how early, and when it stays quiet. The permission
// belongs to a device and is asked from the browser (src/app/reminders).
import {
  addDays,
  DAY,
  isBoolean,
  isTime,
  minuteOf,
  momentAt,
  oneOf,
  readFields,
  storedValue,
  toDay,
  toMinutes,
} from '@/shared/lib/index.ts';

export type ReminderKind =
  | 'events'
  | 'tasks'
  | 'deadlines'
  | 'habits'
  | 'focus'
  | 'review';

export interface NotificationSettings extends Record<ReminderKind, boolean> {
  on: boolean; // the switch for all of them
  before: number; // minutes before an event or a task with an hour
  dueBefore: number; // minutes before a deadline with an hour
  dueAt: string; // HH:MM on the day of a deadline without one
  quiet: boolean;
  quietFrom: string;
  quietTo: string; // not later than the start: on the next day
  quietMode: 'skip' | 'later'; // drop what falls inside, or wait for the end
  hideText: boolean; // notifications of the system do not say what it is about
}

export const DEFAULT_NOTIFICATIONS: NotificationSettings = {
  on: false,
  events: true,
  tasks: false,
  deadlines: true,
  habits: true,
  focus: true,
  review: true,
  before: 15,
  dueBefore: 60,
  dueAt: '09:00',
  quiet: true,
  quietFrom: '23:00',
  quietTo: '08:00',
  quietMode: 'later',
  hideText: false,
};

export const BEFORE = [0, 5, 10, 15, 30, 60];
export const DUE_BEFORE = [30, 60, 120, 180, DAY];

export const notificationStore = storedValue<NotificationSettings>(
  'notifications',
  (raw) =>
    readFields(raw, DEFAULT_NOTIFICATIONS, {
      on: isBoolean,
      events: isBoolean,
      tasks: isBoolean,
      deadlines: isBoolean,
      habits: isBoolean,
      focus: isBoolean,
      review: isBoolean,
      before: oneOf(...BEFORE),
      dueBefore: oneOf(...DUE_BEFORE),
      dueAt: isTime,
      quiet: isBoolean,
      quietFrom: isTime,
      quietTo: isTime,
      quietMode: oneOf('skip', 'later'),
      hideText: isBoolean,
    }),
);

// What is wrong with the times, or null
export function notificationsError(
  settings: NotificationSettings,
): string | null {
  const { dueAt, quiet, quietFrom, quietTo } = settings;
  if (!dueAt) return 'Deadlines without an hour need a time to remind at.';
  return quiet && (!quietFrom || !quietTo || quietFrom === quietTo)
    ? 'Quiet hours need a start and an end that differ.'
    : null;
}

type QuietHours = Pick<NotificationSettings, 'quiet' | 'quietFrom' | 'quietTo'>;

// The end of the quiet hours that a moment falls into, null: it is outside them
export function quietEnd(
  { quiet, quietFrom, quietTo }: QuietHours,
  moment: number,
): number | null {
  if (!quiet) return null;
  const from = toMinutes(quietFrom);
  const to = toMinutes(quietTo);
  const day = toDay(moment);
  const minute = minuteOf(moment);
  const isInside =
    from < to ? minute >= from && minute < to : minute >= from || minute < to;
  if (!isInside) return null;
  // After the start of a night that goes past midnight, the end is tomorrow.
  return momentAt(from > to && minute >= from ? addDays(day, 1) : day, to);
}
