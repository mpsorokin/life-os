// Tasks on the clock: length, moving, overlaps and side-by-side lanes.
// Time inside a day is counted in minutes from midnight.
import { dayAndMonth } from '@/shared/lib/index.ts';
import { saveTask } from './planner.ts';
import { findTask } from './repeats.ts';
import type { Deadline, Planner, Task } from './types.ts';

export const SNAP = 15;
export const DEFAULT_MINUTES = 60;
const DAY = 24 * 60;

export interface Span {
  start: number;
  end: number;
}

// Where a task goes: no time means the whole day, no date means the week
// if there is one, or else the inbox.
export interface Place {
  date: string | null;
  week?: string;
  time: string | null;
  minutes?: number;
}

export function toMinutes(time: string): number {
  const [h = 0, m = 0] = time.split(':').map(Number);
  return h * 60 + m;
}

export const toTime = (minutes: number) =>
  `${String(Math.floor(minutes / 60) % 24).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;

export const minutesOf = (task: { minutes?: number }) =>
  task.minutes ?? DEFAULT_MINUTES;

export function spanOf(task: Task): Span | null {
  if (!task.time) return null;
  const start = toMinutes(task.time);
  return { start, end: Math.min(start + minutesOf(task), DAY) };
}

const clamp = (value: number, min: number, max: number) =>
  Math.min(Math.max(value, min), max);

const snap = (minutes: number) => Math.round(minutes / SNAP) * SNAP;

// Snaps to the grid and keeps the task between `from` and `to`.
export const snapStart = (start: number, minutes: number, from = 0, to = DAY) =>
  clamp(snap(start), from, Math.max(from, Math.min(to - minutes, DAY - SNAP)));

// The half hour a tap on an empty place falls into
export const slotAt = (minute: number) => Math.floor(minute / 30) * 30;

export const snapLength = (minutes: number, start: number) =>
  clamp(snap(minutes), SNAP, DAY - start);

// «1 ч 15 мин»
export const lengthLabel = (minutes: number) =>
  [
    minutes >= 60 && `${Math.floor(minutes / 60)} ч`,
    (minutes % 60 > 0 || minutes === 0) && `${minutes % 60} мин`,
  ]
    .filter(Boolean)
    .join(' ');

// «19:00–20:15»
export const spanLabel = ({ start, end }: Span) =>
  `${toTime(start)}–${toTime(end)}`;

// «до 28 декабря, 18:00»
export const dueLabel = ({ date, time }: Deadline) =>
  `до ${[dayAndMonth(date), time].filter(Boolean).join(', ')}`;

export function placeTask(planner: Planner, id: string, place: Place): Planner {
  const task = findTask(planner, id);
  if (!task) return planner;
  const { date, minutes = task.minutes } = place;
  // A task without a date loses its time and the main mark.
  return saveTask(planner, {
    ...task,
    date,
    week: date ? undefined : place.week,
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
