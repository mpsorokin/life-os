// Where the time went: tracked entries, measured workouts and focus. Focus says how
// concentrated the work was and never adds minutes to it.
import {
  findTask,
  runningEntry,
  type FocusSession,
  type Planner,
  type TimeEntry,
  type Workout,
} from '@/entities/planner/index.ts';
import {
  addDays,
  groupBy,
  lengthOf,
  mergeSpans,
  minuteOf,
  momentAt,
  planDay,
  toDay,
  type Span,
} from '@/shared/lib/index.ts';
import {
  areaOf,
  fits,
  ofEntry,
  type Area,
  type Belongs,
  type Filter,
} from './areas.ts';
import { isIn, type Range } from './period.ts';

const MINUTE = 60_000;

// The part of an entry on one day, in milliseconds
export interface Piece extends Span {
  entry: TimeEntry;
  day: string;
  minutes: number;
  area: Area;
  belongs: Belongs;
}

// Whole minutes on both sides of midnight that add up to the length of the entry
function piecesOf(planner: Planner, entry: TimeEntry, range: Range): Piece[] {
  const { start, end } = entry;
  if (end === null || end <= start) return [];
  const belongs = ofEntry(planner, entry);
  const area = areaOf(planner, belongs);
  const upTo = (moment: number) => Math.round((moment - start) / MINUTE);
  const pieces: Piece[] = [];
  for (
    let day = toDay(start), from = start;
    from < end;
    day = addDays(day, 1)
  ) {
    const to = Math.min(end, momentAt(addDays(day, 1), 0));
    if (isIn(range, day))
      pieces.push({
        entry,
        day,
        start: from,
        end: to,
        minutes: upTo(to) - upTo(from),
        area,
        belongs,
      });
    from = to;
  }
  return pieces;
}

export interface Clash {
  first: Piece;
  second: Piece;
  minutes: number;
}

// Pieces that take the same time
function clashesOf(pieces: Piece[]): Clash[] {
  const sorted = [...pieces].sort((a, b) => a.start - b.start);
  return sorted.flatMap((first, i) => {
    const clashes: Clash[] = [];
    for (const second of sorted.slice(i + 1)) {
      if (second.start >= first.end) break;
      const minutes = Math.round(
        (Math.min(first.end, second.end) - second.start) / MINUTE,
      );
      if (minutes > 0) clashes.push({ first, second, minutes });
    }
    return clashes;
  });
}

// Minutes by the hour of the day they were worked in
function hoursOfDay(pieces: Piece[]): number[] {
  const hours = Array.from({ length: 24 }, () => 0);
  for (const { start, end } of pieces)
    for (let from = start; from < end;) {
      const minute = minuteOf(from);
      const next = from - (from % MINUTE) + (60 - (minute % 60)) * MINUTE;
      const to = Math.min(end, next);
      const hour = Math.floor(minute / 60);
      hours[hour] = (hours[hour] ?? 0) + (to - from) / MINUTE;
      from = to;
    }
  return hours;
}

/* Focus */

export interface FocusPart {
  entry: TimeEntry;
  minutes: number;
}

// How the minutes of a session are spread over the entries it falls into. Time out
// of them is left out, and entries that overlap share it.
export function focusParts(
  { start, end, minutes }: FocusSession,
  entries: TimeEntry[],
): FocusPart[] {
  if (start === undefined || end === undefined || end <= start) return [];
  const parts = entries.flatMap((entry) => {
    const common = Math.min(entry.end ?? 0, end) - Math.max(entry.start, start);
    return common > 0 ? [{ entry, common }] : [];
  });
  const whole = Math.max(
    end - start,
    parts.reduce((sum, { common }) => sum + common, 0),
  );
  return parts.map(({ entry, common }) => ({
    entry,
    minutes: (minutes * common) / whole,
  }));
}

export interface FocusItem {
  session: FocusSession;
  parts: FocusPart[];
}

/* The report */

export interface WorkoutTime {
  workout: Workout;
  // 'tracked': the same time is among the entries, so the length is not added
  state: 'counted' | 'tracked' | 'unknown';
}

// Workouts whose time was tracked as well. The task they share says so. Without one an
// entry of the gym belongs to a workout only if there is nothing else it could be: one
// such task and one such workout on the day.
function trackedWorkouts(planner: Planner, entries: TimeEntry[]): Set<string> {
  const done = planner.workouts.filter((workout) => workout.done);
  const byTask = groupBy(done, ({ taskId }) => taskId);
  const dayOf = ({ start }: TimeEntry) => planDay(start);
  const tracked = new Set<string>();
  const loose = new Map<string, Set<string>>(); // day → tasks that no workout knows
  for (const entry of entries) {
    if (!entry.task) continue;
    const own = byTask.get(entry.task);
    if (own) {
      for (const { id, date } of own)
        if (own.length === 1 || date === dayOf(entry)) tracked.add(id);
    } else if (findTask(planner, entry.task)?.dir === 'gym') {
      const day = dayOf(entry);
      loose.set(day, (loose.get(day) ?? new Set()).add(entry.task));
    }
  }
  const byDay = groupBy(byTask.get(undefined) ?? [], ({ date }) => date);
  for (const [day, tasks] of loose) {
    const [first, ...others] = byDay.get(day) ?? [];
    if (first && others.length === 0 && tasks.size === 1) tracked.add(first.id);
  }
  return tracked;
}

export interface TimeReport {
  pieces: Piece[];
  workouts: WorkoutTime[];
  areas: Map<Area, { minutes: number; focus: number }>;
  total: number; // the sum of the areas
  clashes: Clash[];
  net: number; // the total with overlapping time counted once
  hours: number[];
  focus: FocusItem[];
  focusTotal: number;
  focusInside: number; // the part of it inside tracked time
  running: TimeEntry | undefined;
}

export function timeReport(
  planner: Planner,
  range: Range,
  filter: Filter,
): TimeReport {
  const finished = planner.time.filter(({ end }) => end !== null);
  const pieces = finished
    .flatMap((entry) => piecesOf(planner, entry, range))
    .filter(({ belongs }) => fits(filter, belongs))
    .sort((a, b) => a.start - b.start);

  const tracked = trackedWorkouts(planner, finished);
  const workouts = planner.workouts
    .filter(
      ({ done, date }) =>
        done && isIn(range, date) && fits(filter, { dir: 'gym' }),
    )
    .map((workout): WorkoutTime => ({
      workout,
      state: !workout.minutes
        ? 'unknown'
        : tracked.has(workout.id)
          ? 'tracked'
          : 'counted',
    }));

  const areas: TimeReport['areas'] = new Map();
  const add = (area: Area, minutes: number, focus = 0) => {
    const was = areas.get(area) ?? { minutes: 0, focus: 0 };
    areas.set(area, {
      minutes: was.minutes + minutes,
      focus: was.focus + focus,
    });
  };
  for (const { area, minutes } of pieces) add(area, minutes);
  for (const { workout, state } of workouts)
    if (state === 'counted') add('dir:gym', workout.minutes ?? 0);

  const focus = planner.focus
    .filter(({ date }) => isIn(range, date))
    .map((session) => ({ session, parts: focusParts(session, finished) }))
    .filter(
      ({ session, parts }) =>
        (!filter.project && !filter.dir) ||
        (session.task
          ? fits(
              filter,
              ofEntry(planner, { project: null, task: session.task }),
            )
          : parts.some(({ entry }) => fits(filter, ofEntry(planner, entry)))),
    );
  let inside = 0;
  for (const { parts } of focus)
    for (const { entry, minutes } of parts) {
      inside += minutes;
      const area = areaOf(planner, ofEntry(planner, entry));
      if (areas.has(area)) add(area, 0, minutes);
    }

  const total = [...areas.values()].reduce(
    (sum, { minutes }) => sum + minutes,
    0,
  );
  const clashes = clashesOf(pieces);
  const twice = lengthOf(pieces) - lengthOf(mergeSpans(pieces));
  return {
    pieces,
    workouts,
    areas,
    total,
    clashes,
    net: total - Math.round(twice / MINUTE),
    hours: hoursOfDay(pieces),
    focus,
    focusTotal: focus.reduce((sum, { session }) => sum + session.minutes, 0),
    focusInside: Math.round(inside),
    running: runningEntry(planner),
  };
}
