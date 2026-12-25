// Tasks on the clock: length, moving, overlaps and side-by-side lanes.
// Time inside a day is counted in minutes from midnight.
import {
  dayAndMonth,
  timeLabel,
  toMinutes,
  toTime,
} from '@/shared/lib/index.ts';
import { saveTask } from '../planner.ts';
import { findTask } from './repeats.ts';
import type { Deadline, Planner, Task } from '../types.ts';

export const SNAP = 15;
export const DEFAULT_MINUTES = 60;
const DAY = 24 * 60;

export interface Span {
  start: number;
  end: number;
}

// Where a task goes: no time means the whole day, no date means the week
// if there is one, or else the inbox or someday.
export interface Place {
  date: string | null;
  week?: string;
  someday?: boolean;
  time: string | null;
  minutes?: number;
}

export const minutesOf = (task: { minutes?: number }) =>
  task.minutes ?? DEFAULT_MINUTES;

export function spanOf(task: Task): Span | null {
  if (!task.time) return null;
  const start = toMinutes(task.time);
  return { start, end: Math.min(start + minutesOf(task), DAY) };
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
    Math.max(from, Math.min(to - minutes, DAY - step)),
  );

// The half hour a tap on an empty place falls into
export const slotAt = (minute: number) => Math.floor(minute / 30) * 30;

export const snapLength = (minutes: number, start: number, step = SNAP) =>
  clamp(snap(minutes, step), step, DAY - start);

// One press of an arrow: moves a task by some minutes or changes its length
export function nudge(span: Span, by: number, resize: boolean, step = SNAP) {
  const { start } = span;
  const minutes = span.end - start;
  return resize
    ? { time: toTime(start), minutes: snapLength(minutes + by, start, step) }
    : { time: toTime(snapStart(start + by, minutes, 0, DAY, step)), minutes };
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

// “by 28 December, 18:00”
export const dueLabel = ({ date, time }: Deadline) =>
  `by ${[dayAndMonth(date), time && timeLabel(time)].filter(Boolean).join(', ')}`;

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
    ...(minutes === undefined ? {} : { minutes }),
    ...(date ? {} : { main: false }),
  });
}

export interface Overlap extends Span {
  first: Task;
  second: Task;
}

// Pairs of open tasks of one day that take the same time, earliest first
export function overlapsOf(tasks: Task[]): Overlap[] {
  const timed = tasks
    .flatMap((task) => {
      const span = spanOf(task);
      return span && !task.done ? [{ task, ...span }] : [];
    })
    .sort((a, b) => a.start - b.start || a.end - b.end);
  return timed.flatMap((a, i) =>
    timed
      .slice(i + 1)
      .filter((b) => b.start < a.end)
      .map((b) => ({
        first: a.task,
        second: b.task,
        start: b.start,
        end: Math.min(a.end, b.end),
      })),
  );
}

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
