// Tasks on the clock: length, moving, overlaps and side-by-side lanes.
// Time inside a day is counted in minutes from midnight. A day of the plan may go on
// after it: 1470 is 00:30 of the next date, and it is still the same day.
import {
  addDays,
  DAY,
  dayAndMonth,
  lengthOf,
  mergeSpans,
  timeLabel,
  toMinutes,
  toTime,
  type Span,
} from '@/shared/lib/index.ts';
import { saveTask } from '../planner.ts';
import { findTask } from './repeats.ts';
import type { CalendarEvent, Deadline, Planner, Task } from '../types.ts';

export type { Span };

export const SNAP = 15;
export const DEFAULT_MINUTES = 60;

// Where a task goes: no time means the whole day, no date means the week
// if there is one, or else the inbox or someday.
export interface Place {
  date: string | null;
  week?: string;
  someday?: boolean;
  time: string | null;
  night?: boolean; // after midnight, still in the plan of `date`
  minutes?: number;
}

export const minutesOf = (task: { minutes?: number }) =>
  task.minutes ?? DEFAULT_MINUTES;

// The minute a time stands for in the day of the plan, and back
export const taskStart = ({ time, night }: { time: string; night?: boolean }) =>
  toMinutes(time) + (night ? DAY : 0);
export const atMinute = (minute: number) => ({
  time: toTime(minute),
  ...(minute >= DAY && { night: true }),
});

// The end may be after midnight: a task is never cut or counted twice.
export function spanOf({ time, night, minutes }: Task): Span | null {
  if (!time) return null;
  const start = taskStart({ time, night });
  return { start, end: start + minutesOf({ minutes }) };
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const snap = (minutes: number, step: number) =>
  Math.round(minutes / step) * step;

// Snaps to the grid and keeps the task between `from` and `to`.
export const snapStart = (
  start: number,
  minutes: number,
  from = 0,
  to = DAY,
  step = SNAP,
) =>
  clamp(
    snap(start, step),
    from,
    Math.max(from, Math.min(to - minutes, to - step)),
  );

// The half hour a tap on an empty place falls into
export const slotAt = (minute: number) => Math.floor(minute / 30) * 30;

export const snapLength = (
  minutes: number,
  start: number,
  step = SNAP,
  to = DAY,
) => clamp(snap(minutes, step), step, Math.max(step, to - start));

// One press of an arrow: moves a task by some minutes or changes its length
export function nudge(
  span: Span,
  by: number,
  resize: boolean,
  step = SNAP,
  to = DAY,
) {
  const { start } = span;
  const minutes = span.end - start;
  return resize
    ? {
        ...atMinute(start),
        minutes: snapLength(minutes + by, start, step, to),
      }
    : { ...atMinute(snapStart(start + by, minutes, 0, to, step)), minutes };
}

// The part of a day that a grid shows, wider for earlier or later items
export function hourScale(
  spans: Span[],
  shown: Span = { start: 7 * 60, end: 23 * 60 },
) {
  const from =
    Math.min(...[shown, ...spans].map((s) => Math.floor(s.start / 60))) * 60;
  const to =
    Math.max(...[shown, ...spans].map((s) => Math.ceil(s.end / 60))) * 60;
  return {
    from,
    to,
    hours: Array.from({ length: (to - from) / 60 }, (_, i) => from + i * 60),
    share: (minute: number) => ((minute - from) / (to - from)) * 100, // percent
    minuteAt: (share: number) => from + share * (to - from), // share: 0 to 1
  };
}
export type HourScale = ReturnType<typeof hourScale>;

// “1 h 15 min”
export const lengthLabel = (minutes: number) =>
  [
    minutes >= 60 && `${Math.floor(minutes / 60)} h`,
    (minutes % 60 > 0 || minutes === 0) && `${minutes % 60} min`,
  ]
    .filter(Boolean)
    .join(' ');

// “19:00–20:15”
export const spanLabel = ({ start, end }: Span) =>
  `${timeLabel(toTime(start))}–${timeLabel(toTime(end))}`;

// The same with the date if it starts after the midnight of its day:
// “26 December · 00:30–01:15”
export const spanOn = (day: string, span: Span) =>
  `${nightDate(day, span.start)}${spanLabel(span)}`;

export const startOn = (day: string, start: number) =>
  `${nightDate(day, start)}${timeLabel(toTime(start))}`;

const nightDate = (day: string, start: number) =>
  start < DAY ? '' : `${dayAndMonth(addDays(day, 1))} · `;

// “28 December, 18:00”
export const dueTime = ({ date, time }: Deadline) =>
  [dayAndMonth(date), time && timeLabel(time)].filter(Boolean).join(', ');

// “by 28 December, 18:00”
export const dueLabel = (due: Deadline) => `by ${dueTime(due)}`;

export function placeTask(planner: Planner, id: string, place: Place): Planner {
  const task = findTask(planner, id);
  if (!task) return planner;
  const { date, minutes = task.minutes } = place;
  // A task without a date loses its time and the main mark.
  return saveTask(planner, {
    ...task,
    date,
    week: date ? undefined : place.week,
    someday: date || place.week ? undefined : place.someday,
    time: date ? place.time : null,
    night: (date !== null && place.time !== null && place.night) || undefined,
    ...(minutes === undefined ? {} : { minutes }),
    ...(date ? {} : { main: false }),
  });
}

// Something on the hours of a day: a task or a piece of an event
export type Entry = Span & { id: string; title: string } & (
    | { task: Task; event?: undefined }
    | { event: CalendarEvent; task?: undefined }
  );

export const taskEntries = (tasks: Task[]): (Entry & { task: Task })[] =>
  tasks.flatMap((task) => {
    const span = spanOf(task);
    return span ? [{ id: task.id, title: task.title, task, ...span }] : [];
  });

export interface Overlap extends Span {
  first: Entry;
  second: Entry;
}

const takesTime = ({ task, event }: Entry) =>
  task ? !task.done : event.kind !== 'reminder';

// A task inside a block is what the block is for.
const isInside = (task: Entry, block: Entry) =>
  task.task !== undefined &&
  block.event?.kind === 'block' &&
  task.start >= block.start &&
  task.end <= block.end;

// Pairs that take the same time of one day, earliest first
export function overlapsOf(entries: Entry[]): Overlap[] {
  const timed = entries
    .filter(takesTime)
    .sort((a, b) => a.start - b.start || a.end - b.end);
  return timed.flatMap((a, i) =>
    timed
      .slice(i + 1)
      .filter((b) => b.start < a.end && !isInside(a, b) && !isInside(b, a))
      .map((b) => ({
        first: a,
        second: b,
        start: b.start,
        end: Math.min(a.end, b.end),
      })),
  );
}

// How to undo an overlap: the task that moves and its new start. An event never
// moves by itself. Null: both are events or there is no room before `to`.
export function apartFrom(
  { first, second }: Overlap,
  entries: Entry[],
  to = DAY,
  step = SNAP,
): { task: Task; start: number } | null {
  const [moved, stays] = second.task ? [second, first] : [first, second];
  if (!moved.task) return null;
  const minutes = moved.end - moved.start;
  const up = (minute: number) => Math.ceil(minute / step) * step;
  const others = entries
    .filter((entry) => entry.id !== moved.id && takesTime(entry))
    .sort((a, b) => a.start - b.start);
  let start = up(stays.end);
  for (const other of others)
    if (other.start < start + minutes && other.end > start)
      start = up(other.end);
  return start + minutes <= to ? { task: moved.task, start } : null;
}

// How many minutes of a block have tasks in them
export const filledIn = (block: Entry, entries: Entry[]) =>
  lengthOf(mergeSpans(entries.filter((entry) => isInside(entry, block))));

// Greedy lanes: tasks that touch each other get different ones.
// `lanes` is how many lanes the whole touching group needs.
export function laneOut<T extends Span>(
  items: T[],
): (T & { lane: number; lanes: number })[] {
  const placed: (T & { lane: number; lanes: number })[] = [];
  let group: typeof placed = [];
  let ends: number[] = [];
  const close = () => {
    for (const item of group) item.lanes = ends.length;
    group = [];
    ends = [];
  };
  for (const item of [...items].sort(
    (a, b) => a.start - b.start || b.end - a.end,
  )) {
    if (ends.every((end) => end <= item.start)) close();
    const free = ends.findIndex((end) => end <= item.start);
    const lane = free < 0 ? ends.length : free;
    ends[lane] = item.end;
    const next = { ...item, lane, lanes: 1 };
    group.push(next);
    placed.push(next);
  }
  close();
  return placed;
}
