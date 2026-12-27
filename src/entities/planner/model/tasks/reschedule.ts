// Moving a task to another time: free windows that hold it, and what a move leads to.
// The windows are those of freeTime.ts, counted as if the task were not in the plan.
import {
  addDays,
  commonSpans,
  counted,
  DAY,
  daysBetween,
  momentAt,
  mondayOf,
  planDay,
  toDay,
  toMinutes,
  weekdayOf,
} from '@/shared/lib/index.ts';
import { removeTask, tasksOfWeek, tasksOn } from '../planner.ts';
import type { Deadline, Planner, RepeatRule, Task } from '../types.ts';
import {
  freeSlots,
  isStillFree,
  MINUTE,
  onGrid,
  slotsFor,
  slotSpan,
  taskSlot,
  type FreeRules,
  type Slot,
} from './freeTime.ts';
import {
  fallsOn,
  findTask,
  occurrenceDay,
  repeatOf,
  repeatTask,
} from './repeats.ts';
import { atMinute, taskStart, type Place, type Span } from './schedule.ts';

export type PartOfDay = 'morning' | 'afternoon' | 'evening';

const PARTS: Record<PartOfDay, Span> = {
  morning: { start: 0, end: 12 * 60 },
  afternoon: { start: 12 * 60, end: 18 * 60 },
  evening: { start: 18 * 60, end: 2 * DAY }, // the night belongs to it
};

export interface Search extends FreeRules {
  minutes: number; // how long the task takes
  now: number;
  allowedOn: (day: string) => Span[]; // when anything may be planned
}

/* The deadline */

// The moment to be done by. Without an hour it is the end of its real date.
const dueMoment = ({ date, time }: Deadline) =>
  momentAt(date, time ? toMinutes(time) : DAY);

// Whether the task would end after its deadline there
export function isLatePlace(
  { due }: Pick<Task, 'due'>,
  { date, week, time, night }: Place,
  minutes: number,
): boolean {
  if (!due) return false;
  if (date && time)
    return (
      momentAt(date, taskStart({ time, night })) + minutes * MINUTE >
      dueMoment(due)
    );
  const from = date ?? week;
  return from !== undefined && from !== null && due.date < from;
}

/* Windows */

// Free windows of a day where the task fits, except for the place it has now.
// `rest` is the plan without the task.
function windowsOn(
  rest: Planner,
  task: Task,
  day: string,
  search: Search,
  part?: PartOfDay,
): Slot[] {
  const { minutes, now, step, buffer, shortest, allowedOn } = search;
  const allowed = part
    ? commonSpans(allowedOn(day), [PARTS[part]])
    : allowedOn(day);
  const slots = freeSlots(rest, day, allowed, now, {
    buffer,
    step,
    shortest: Math.min(shortest, minutes),
  });
  const [here] = taskSlot(task);
  return slotsFor(
    slots.map((slot) =>
      slot.start === here?.start
        ? { ...slot, start: onGrid(here.end, step) }
        : slot,
    ),
    minutes,
  );
}

const placeIn = (day: string, slot: Slot, minutes: number): Place => ({
  date: day,
  ...atMinute(slotSpan(day, slot).start),
  minutes,
});

function firstPlace(
  rest: Planner,
  task: Task,
  day: string,
  search: Search,
  part?: PartOfDay,
): Place | null {
  const [slot] = windowsOn(rest, task, day, search, part);
  return slot ? placeIn(day, slot, search.minutes) : null;
}

// The first window of one day, null: there is no room
export const placeOn = (
  planner: Planner,
  task: Task,
  day: string,
  search: Search,
) => firstPlace(removeTask(planner, task.id), task, day, search);

// Whether an offered place still holds the task. One without an hour always does.
export function isPlaceFree(
  planner: Planner,
  task: Task,
  { date, time, night }: Place,
  search: Search,
): boolean {
  if (!date || !time) return true;
  const start = momentAt(date, taskStart({ time, night }));
  return isStillFree(
    freeSlots(
      removeTask(planner, task.id),
      date,
      search.allowedOn(date),
      search.now,
      { ...search, shortest: Math.min(search.shortest, search.minutes) },
    ),
    start,
    search.minutes,
  );
}

/* The menu */

export type MoveId =
  | 'later'
  | 'morning'
  | 'evening'
  | 'saturday'
  | 'sunday'
  | 'week'
  | 'someday';

export interface MoveOption {
  id: MoveId;
  day: string | null; // where a window was looked for
  place: Place | null; // null: there is no room
  isOff: boolean; // no time is set aside for plans on that day at all
}

// The usual moves with the exact place each one leads to
export function moveOptions(
  planner: Planner,
  task: Task,
  search: Search,
): MoveOption[] {
  const { now, allowedOn } = search;
  const rest = removeTask(planner, task.id);
  const today = planDay(now);
  const tomorrow = addDays(today, 1);
  const on = (
    id: MoveId,
    day: string,
    part?: PartOfDay,
    from = now,
  ): MoveOption => ({
    id,
    day,
    place: firstPlace(rest, task, day, { ...search, now: from }, part),
    isOff: allowedOn(day).length === 0,
  });
  // Later than where it stands, if that is still ahead
  const [here] = task.date === today ? taskSlot(task) : [];
  const after = here && here.start >= now ? here.end : now;
  const monday = mondayOf(today);
  const weekend = (
    [
      ['saturday', addDays(monday, 5)],
      ['sunday', addDays(monday, 6)],
    ] as const
  ).filter(([, day]) => day > today);
  const loose = (id: MoveId, place: Place): MoveOption => ({
    id,
    day: null,
    place,
    isOff: false,
  });
  return [
    on('later', today, undefined, after),
    on('morning', tomorrow, 'morning'),
    on('evening', tomorrow, 'evening'),
    ...weekend.map(([id, day]) => on(id, day)),
    loose('week', { date: null, week: addDays(monday, 7), time: null }),
    loose('someday', { date: null, time: null, someday: true }),
  ];
}

/* The next available windows */

export const HORIZONS = [7, 28] as const; // days to look through
const SHOWN = 3;

export interface Suggestion {
  place: Place;
  why: string;
}

export interface Suggestions {
  list: Suggestion[];
  // The deadline is what leaves no room, and it falls within the days looked through
  isDueTight: boolean;
  isAllAbove: boolean; // there are windows, but each of them is offered already
}

const isSameTime = (a: Place, b: Place) =>
  a.date === b.date &&
  a.time === b.time &&
  Boolean(a.night) === Boolean(b.night);

const beforeDue = (due: Deadline, day: string) => {
  const left = daysBetween(day, due.date);
  return left <= 0
    ? 'on the day of the deadline'
    : `${counted(left, 'day')} before the deadline`;
};

// Up to three windows: those in the wanted part of a day first, then the nearest.
// A deadline that is still ahead is never crossed. One that has passed limits
// nothing: the task has to be done anyway.
export function suggestPlaces(
  planner: Planner,
  task: Task,
  search: Search,
  days: number,
  part?: PartOfDay,
  offered: Place[] = [], // are on the screen already
): Suggestions {
  const { now, minutes } = search;
  const rest = removeTask(planner, task.id);
  const today = planDay(now);
  const due = task.due && dueMoment(task.due) > now ? task.due : undefined;
  const last = due ? dueMoment(due) : Infinity;
  const find = (wanted?: PartOfDay) =>
    Array.from({ length: days }, (_, i) => addDays(today, i)).flatMap((day) =>
      windowsOn(rest, task, day, search, wanted)
        .filter(({ start }) => start + minutes * MINUTE <= last)
        .map((slot) => ({ day, slot })),
    );
  const all = find();
  const soonest = all[0]?.slot.start;
  const inPart = part ? find(part) : all;
  const { start, end } = part ? PARTS[part] : { start: 0, end: 0 };
  const others = part
    ? all.filter(({ day, slot }) => {
        const from = slotSpan(day, slot).start;
        return from < start || from >= end;
      })
    : [];
  const list = [
    ...inPart.map((found) => ({ ...found, fits: true })),
    ...others.map((found) => ({ ...found, fits: false })),
  ]
    .map((found) => ({
      ...found,
      place: placeIn(found.day, found.slot, minutes),
    }))
    .filter(({ place }) => !offered.some((other) => isSameTime(other, place)))
    .slice(0, SHOWN)
    .map(({ day, slot, fits, place }) => ({
      place,
      why: [
        slot.start === soonest && 'the soonest',
        !fits && part && `not in the ${part}`,
        due && beforeDue(due, day),
      ]
        .filter(Boolean)
        .join(', '),
    }));
  return {
    list,
    isDueTight:
      all.length === 0 &&
      due !== undefined &&
      due.date < addDays(toDay(now), days),
    isAllAbove: list.length === 0 && all.length > 0,
  };
}

/* Repeats */

// Whether another occurrence of the same series is there already
export function comesTwice(
  planner: Planner,
  task: Task,
  { date, week }: Place,
): boolean {
  const repeat = repeatOf(planner, task.id);
  if (!repeat) return false;
  const there = date
    ? tasksOn(planner, date)
    : week
      ? tasksOfWeek(planner, week)
      : [];
  return there.some(
    ({ id }) => id !== task.id && repeatOf(planner, id) === repeat,
  );
}

// The weekday of the moved occurrence changes, the other ones of the rule stay.
function shiftRule(rule: RepeatRule, from: string, to: string): RepeatRule {
  if (rule.unit !== 'week' || !rule.days) return rule;
  const days = rule.days.map((day) =>
    day === weekdayOf(from) ? weekdayOf(to) : day,
  );
  return { ...rule, days: [...new Set(days)].sort((a, b) => a - b) };
}

// Moves an occurrence with all later ones: the past keeps the old rule. Deadlines
// go along, as many days after each occurrence as before. A series needs a day, or a
// week if it is for whole weeks, and it cannot begin before the occurrence it is cut
// at.
export function moveSeries(
  planner: Planner,
  id: string,
  place: Place,
  newId: string,
): Planner {
  const task = findTask(planner, id);
  const repeat = repeatOf(planner, id);
  const from = occurrenceDay(id);
  const to = place.date ?? place.week;
  if (!task || !repeat || !from || !to || to < from) return planner;
  if (!place.date && !repeat.weekly) return planner; // days do not turn into weeks
  const { minutes = task.minutes } = place;
  return repeatTask(
    planner,
    {
      ...task,
      date: place.date,
      week: place.date ? undefined : place.week,
      someday: undefined,
      time: place.date && place.time,
      night: (place.date && place.time && place.night) || undefined,
      ...(minutes !== undefined && { minutes }),
      ...(repeat.due && {
        due: { date: addDays(to, repeat.due.after), time: repeat.due.time },
      }),
    },
    shiftRule(repeat.rule, from, to),
    repeat.until !== null && repeat.until < to ? to : repeat.until,
    newId,
  );
}

export interface SeriesMove {
  was: string[]; // the next days of the series
  will: string[];
  dropped: number; // later ones that were changed by hand: they follow the new rule
}

const AHEAD = 5;

// The days that a move of a series touches, before it is made
export function previewSeries(
  planner: Planner,
  id: string,
  place: Place,
): SeriesMove {
  const NEW = 'preview';
  const from = occurrenceDay(id) ?? '';
  const after = moveSeries(planner, id, place, NEW);
  const daysOf = (repeatId: string | undefined, plan: Planner) => {
    const repeat = plan.repeats.find((other) => other.id === repeatId);
    const days: string[] = [];
    if (!repeat) return days;
    // Five times once in twelve years is as rare as it gets.
    const start = from > repeat.start ? from : repeat.start;
    for (let i = 0; i < 366 * 12 * AHEAD && days.length < AHEAD; i++) {
      const day = addDays(start, i);
      if (repeat.until !== null && day > repeat.until) break;
      if (fallsOn(repeat, day)) days.push(day);
    }
    return days;
  };
  const repeat = repeatOf(planner, id);
  return {
    was: daysOf(repeat?.id, planner),
    will: daysOf(NEW, after),
    dropped: planner.tasks.filter(
      (task) =>
        !task.done &&
        task.id !== id &&
        repeat !== undefined &&
        repeatOf(planner, task.id) === repeat &&
        (occurrenceDay(task.id) ?? '') > from,
    ).length,
  };
}
