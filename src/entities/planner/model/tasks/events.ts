// Meetings, blocks of time and reminders. They are never “done”, so nothing here
// counts among the tasks. Their dates are real ones: a meeting at 00:45 on the 26th
// stays there even when the plan of the 25th goes on until 03:00.
import {
  addDays,
  DAY,
  dayAndMonth,
  daysBetween,
  dayWindow,
  isNight,
  timeLabel,
  toMinutes,
  toTime,
  upsert,
} from '@/shared/lib/index.ts';
import type { CalendarEvent, EventKind, Planner } from '../types.ts';
import { tasksOn } from '../planner.ts';
import { taskEntries, type Entry, type Span } from './schedule.ts';

export const EVENT_KINDS: Record<EventKind, string> = {
  event: 'Event',
  block: 'Block',
  reminder: 'Reminder',
};

export const saveEvent = (planner: Planner, event: CalendarEvent): Planner => ({
  ...planner,
  events: upsert(planner.events, event),
});

export const removeEvent = (planner: Planner, id: string): Planner => ({
  ...planner,
  events: planner.events.filter((event) => event.id !== id),
});

// From start to end in minutes from the midnight of a day, whole: the start may be
// on the day before and the end days later. A reminder has no length.
export function eventSpan(
  { date, time, end }: Pick<CalendarEvent, 'date' | 'time' | 'end'>,
  day: string,
): Span {
  const at = (d: string, t: string) => daysBetween(day, d) * DAY + toMinutes(t);
  const start = at(date, time);
  return { start, end: end ? at(end.date, end.time) : start };
}

// The day of the plan it starts in
export const eventDay = ({
  date,
  time,
}: Pick<CalendarEvent, 'date' | 'time'>) =>
  isNight(time) ? addDays(date, -1) : date;

// The date and the time some minutes later
export function timeAfter(date: string, time: string, minutes: number) {
  const minute = toMinutes(time) + minutes;
  return {
    date: addDays(date, Math.floor(minute / DAY)),
    time: toTime(minute),
  };
}

// What a day shows of the events, earliest first. Only here a long one is cut into
// pieces: it is stored whole.
export const eventEntries = (
  planner: Planner,
  day: string,
  window: Span = dayWindow(),
): (Entry & { event: CalendarEvent })[] =>
  planner.events
    .flatMap((event) => {
      const { start, end } = eventSpan(event, day);
      const isHere =
        start < window.end &&
        (end > window.start || (start === end && start >= window.start));
      return isHere
        ? [
            {
              id: event.id,
              title: event.title,
              event,
              start: Math.max(start, window.start),
              end: Math.min(end, window.end),
            },
          ]
        : [];
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);

export const eventsOn = (planner: Planner, day: string) =>
  eventEntries(planner, day).map(({ event }) => event);

// What stands on the hours of a day besides its own tasks: events, and tasks of the
// next morning if the hours go on that far
export const besideTasks = (
  planner: Planner,
  day: string,
  until = dayWindow().end,
): Entry[] => [
  ...eventEntries(planner, day, { start: dayWindow().start, end: until }),
  ...(until > DAY ? taskEntries(tasksOn(planner, addDays(day, 1))) : [])
    .map((entry) => ({
      ...entry,
      start: entry.start + DAY,
      end: entry.end + DAY,
    }))
    .filter(({ start }) => start < until),
];

// “14:00–15:00” on its own day, “26 December · 00:45–01:30” on another one. The
// end has a date if that is not the date of the start.
export function eventLabel({ date, time, end }: CalendarEvent, day: string) {
  const from = `${date === day ? '' : `${dayAndMonth(date)} · `}${timeLabel(time)}`;
  if (!end) return from;
  const to = timeLabel(end.time);
  return end.date === date
    ? `${from}–${to}`
    : `${from} – ${dayAndMonth(end.date)} · ${to}`;
}
