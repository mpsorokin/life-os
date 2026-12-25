// Free time and the load of a day. It is counted in real moments, so an hour that
// the clock skips in spring is not free, and the one it repeats in autumn is.
import {
  addDays,
  commonSpans,
  dayWindow,
  lengthOf,
  mergeSpans,
  minuteIn,
  minuteOf,
  momentAt,
  toMinutes,
  withoutSpans,
} from '@/shared/lib/index.ts';
import { inboxTasks, tasksOfWeek, tasksOn } from '../planner.ts';
import type { CalendarEvent, Planner, Task } from '../types.ts';
import { minutesOf, taskStart, type Span } from './schedule.ts';

export const MINUTE = 60_000;

// In milliseconds since the epoch, unlike the spans of a day
export type Slot = Span;
export type Taken = Slot & { title: string };

export interface FreeRules {
  buffer: number; // minutes to keep before and after everything planned
  step: number; // of the grid that a start falls on
  shortest: number; // minutes, a shorter window is of no use
}

const slotsOf = (day: string, spans: Span[]): Slot[] =>
  spans.map(({ start, end }) => ({
    start: momentAt(day, start),
    end: momentAt(day, end),
  }));

const eventSlot = ({ title, date, time, end }: CalendarEvent): Taken[] =>
  end
    ? [
        {
          title,
          start: momentAt(date, toMinutes(time)),
          end: momentAt(end.date, toMinutes(end.time)),
        },
      ]
    : [];

export function taskSlot(task: Task): Taken[] {
  const { title, date, time, night, minutes } = task;
  if (!date || !time) return [];
  const start = momentAt(date, taskStart({ time, night }));
  return [{ title, start, end: start + minutesOf({ minutes }) * MINUTE }];
}

// What takes time on a day. A task of the day before may run into it, and one of
// the next morning may stand before the end of it.
export const takenAround = (
  planner: Planner,
  day: string,
  counts: (task: Task) => boolean,
): Taken[] => [
  ...[-1, 0, 1]
    .flatMap((ahead) => tasksOn(planner, addDays(day, ahead)))
    .filter(counts)
    .flatMap(taskSlot),
  ...planner.events.flatMap(eventSlot),
];

// The next moment on the grid of the clock
export function onGrid(moment: number, step: number): number {
  const whole = Math.ceil(moment / MINUTE) * MINUTE;
  return whole + ((step - (minuteOf(whole) % step)) % step) * MINUTE;
}

// Windows of a day that are free from now on. `allowed`: when anything may be
// planned at all, in minutes from midnight. What is done takes no time any more.
export function freeSlots(
  planner: Planner,
  day: string,
  allowed: Span[],
  now: number,
  { buffer, step, shortest }: FreeRules,
): Slot[] {
  const ahead = slotsOf(day, allowed).map(({ start, end }) => ({
    start: Math.max(start, now),
    end,
  }));
  const taken = takenAround(planner, day, (task) => !task.done).map(
    ({ start, end }) => ({
      start: start - buffer * MINUTE,
      end: end + buffer * MINUTE,
    }),
  );
  return withoutSpans(ahead, taken)
    .map(({ start, end }) => ({ start: onGrid(start, step), end }))
    .filter(({ start, end }) => end - start >= shortest * MINUTE);
}

export const slotMinutes = ({ start, end }: Slot) =>
  Math.floor((end - start) / MINUTE);

// The windows where something this long can go
export const slotsFor = (slots: Slot[], minutes: number) =>
  slots.filter((slot) => slotMinutes(slot) >= minutes);

// Whether a place that was offered is still free
export const isStillFree = (slots: Slot[], start: number, minutes: number) =>
  slots.some(
    (slot) => slot.start <= start && start + minutes * MINUTE <= slot.end,
  );

// A window on the clock of its day, for labels
export const slotSpan = (day: string, { start, end }: Slot): Span => ({
  start: minuteIn(day, start),
  end: minuteIn(day, end),
});

/* The load of a day */

export interface DayLoad {
  allowed: number; // all in minutes
  taken: number; // of the allowed time. What overlaps counts once
  left: number;
  toPlace: number; // tasks of the day without a time, by their estimates
  unknown: number; // how many of them have no estimate
  outside: number; // tasks and meetings when nothing should be planned
  share: number | null; // null: no time is allowed at all
  over: number;
}

export function dayLoad(
  planner: Planner,
  day: string,
  allowed: Span[],
): DayLoad {
  const open = slotsOf(day, allowed);
  const taken = takenAround(planner, day, () => true);
  const minutes = (slots: Slot[]) => Math.round(lengthOf(slots) / MINUTE);
  const all = minutes(mergeSpans(open));
  const inside = minutes(commonSpans(open, taken));

  const waiting = tasksOn(planner, day).filter(
    (task) => !task.time && !task.done,
  );
  const toPlace = waiting.reduce((sum, task) => sum + (task.minutes ?? 0), 0);

  // A block outside is no mistake: it may be there to keep the night for sleep.
  const own = [
    ...tasksOn(planner, day).flatMap(taskSlot),
    ...commonSpans(
      slotsOf(day, [dayWindow()]),
      planner.events
        .filter((event) => event.kind === 'event')
        .flatMap(eventSlot),
    ),
  ];
  return {
    allowed: all,
    taken: inside,
    left: all - inside,
    toPlace,
    unknown: waiting.filter((task) => task.minutes === undefined).length,
    outside: minutes(withoutSpans(own, open)),
    share: all === 0 ? null : (inside + toPlace) / all,
    over: Math.max(0, inside + toPlace - all),
  };
}

/* What to put into a window */

export interface Waiting {
  task: Task;
  from: 'day' | 'week' | 'inbox';
}

// Open tasks without a time: of the day, of its week, then the inbox. In each
// group the nearest deadline goes first.
export function waitingTasks(planner: Planner, day: string): Waiting[] {
  const byDue = (a: Task, b: Task) =>
    (a.due?.date ?? '9999').localeCompare(b.due?.date ?? '9999');
  const group = (from: Waiting['from'], tasks: Task[]) =>
    tasks
      .filter((task) => !task.done && !task.time)
      .sort(byDue)
      .map((task) => ({ task, from }));
  return [
    ...group('day', tasksOn(planner, day)),
    ...group('week', tasksOfWeek(planner, day)),
    ...group('inbox', inboxTasks(planner)),
  ];
}
