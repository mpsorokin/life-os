// The plan as it was at the start, next to the time that was really spent. The
// history of changes is read back from the plan of today to that moment.
import {
  findTask,
  lastingChanges,
  minutesOf,
  repeatOf,
  type Plan,
  type PlanChange,
  type PlanEvent,
  type Planner,
} from '@/entities/planner/index.ts';
import {
  addDays,
  formatsStore,
  momentAt,
  mondayOf,
  planDay,
} from '@/shared/lib/index.ts';
import { areaOf, fits, ofTask, type Area, type Filter } from './areas.ts';
import { coverage, type Coverage } from './facts.ts';
import { isIn, type Range } from './period.ts';
import { dayOfPlan, namesOf, tasksIn } from './tasks.ts';
import type { TimeReport } from './time.ts';

type Moved = Pick<Plan, 'date' | 'week' | 'minutes'>;
type Timeline = { at: number; event: PlanEvent }[];

export interface PlanItem {
  id: string;
  task: string;
  title: string;
  area: Area;
  day: string;
  minutes: number;
  later: boolean; // added after the start
  guess: boolean; // the task has no estimate, so an hour was taken
}

// A period is planned week by week, so each week has a start of its own.
function weeksOf({ from, to }: Range): Range[] {
  const parts: Range[] = [];
  for (let start = from; start <= to; start = addDays(mondayOf(start), 7)) {
    const sunday = addDays(mondayOf(start), 6);
    parts.push({ from: start, to: sunday < to ? sunday : to });
  }
  return parts;
}

const RECORDED = 5000; // the change is written a moment after the review ends

// The start of the day. On a Monday that was planned in the weekly review it is the
// end of that review: what it planned is the plan of the week, not an addition.
function startOf(planner: Planner, day: string): number {
  const review = planner.reviews.find(
    ({ finished }) => finished?.next === day && planDay(finished.at) === day,
  );
  return review?.finished
    ? review.finished.at + RECORDED
    : momentAt(day, formatsStore.get().dayEnds);
}

export interface PlanReport {
  items: PlanItem[];
  source: Coverage; // 'none': only the plan as it is now is known
  lost: number; // deleted tasks whose place in the plan was never recorded
}

export function planReport(
  planner: Planner,
  changes: PlanChange[],
  since: string | null,
  range: Range,
  filter: Filter,
  times: Map<string, number>,
): PlanReport {
  const lines = new Map<string, Timeline>();
  const repeats = new Map<string, number>(); // when a repeating task was made
  for (const { at, events } of lastingChanges(changes))
    for (const event of events) {
      if (event.kind === 'added' && event.repeats) repeats.set(event.task, at);
      else if (
        event.kind === 'added' ||
        event.kind === 'planned' ||
        event.kind === 'removed'
      )
        lines.set(event.task, [
          ...(lines.get(event.task) ?? []),
          { at, event },
        ]);
    }
  const nameOf = namesOf(planner, changes);

  const now = (id: string): Moved | null => {
    const task = findTask(planner, id);
    return task
      ? { date: task.date, week: task.week ?? null, minutes: minutesOf(task) }
      : null;
  };
  // An occurrence that was never stored stood where its rule had put it.
  const byRule = (id: string): Moved | undefined => {
    const repeat = repeatOf(planner, id);
    const day = id.slice(id.lastIndexOf('@') + 1);
    return (
      repeat && {
        date: repeat.weekly ? null : day,
        week: repeat.weekly ? day : null,
        minutes: minutesOf(repeat.task),
      }
    );
  };
  // Where a task stood at a moment. null: it was not there, undefined: not known
  const planAt = (id: string, moment: number): Moved | null | undefined => {
    const repeat = repeatOf(planner, id);
    if (repeat && (repeats.get(repeat.id) ?? 0) > moment) return null;
    const line = lines.get(id) ?? [];
    const next = line.find(({ at }) => at > moment)?.event;
    if (!next) return now(id);
    if (next.kind === 'added') return null;
    if (next.kind === 'planned') return next.from;
    const last = line.filter(({ at }) => at <= moment).at(-1)?.event;
    if (last?.kind === 'added') return last.plan;
    if (last?.kind === 'planned') return last.to;
    return byRule(id);
  };

  const items: PlanItem[] = [];
  const lost = new Set<string>();
  let known = 0;
  const parts = weeksOf(range);
  for (const part of parts) {
    const isKnown = coverage(since, part) === 'all';
    if (isKnown) known++;
    const start = startOf(planner, part.from);
    const here = new Map(
      tasksIn(planner, part, times, filter).map((item) => [item.task.id, item]),
    );
    const touched = isKnown
      ? [...lines].flatMap(([id, line]) =>
          line.some(({ at }) => at > start) ? id : [],
        )
      : [];
    for (const id of new Set([...here.keys(), ...touched])) {
      const named = nameOf(id);
      if (!named || !fits(filter, named)) continue;
      const item = {
        id: `${part.from}/${id}`,
        task: id,
        title: named.title,
        area: areaOf(planner, named.task ? ofTask(named.task) : named),
        guess: named.task !== undefined && named.task.minutes === undefined,
      };
      const current = here.get(id);
      const was = isKnown ? planAt(id, start) : null;
      if (was === undefined) lost.add(id);
      const day =
        was && dayOfPlan(was, named.task?.done ? times.get(id) : undefined);
      if (was && day && isIn(part, day))
        items.push({ ...item, day, minutes: was.minutes, later: false });
      else if (current)
        items.push({
          ...item,
          day: current.day,
          minutes: minutesOf(current.task),
          later: isKnown,
        });
    }
  }
  return {
    items,
    source: known === 0 ? 'none' : known === parts.length ? 'all' : 'part',
    lost: lost.size,
  };
}

/* Plan and fact side by side */

export interface AreaRow {
  area: Area;
  plan: number;
  later: number;
  actual: number;
  focus: number;
  unknown: number; // workouts that nobody measured
}

export interface Comparison {
  rows: AreaRow[];
  total: Omit<AreaRow, 'area'>;
}

const NOTHING = { plan: 0, later: 0, actual: 0, focus: 0, unknown: 0 };

export function comparePlan(
  { items }: PlanReport,
  { areas, workouts }: TimeReport,
): Comparison {
  const rows = new Map<Area, AreaRow>();
  const add = (area: Area, part: Partial<typeof NOTHING>) => {
    const row = rows.get(area) ?? { area, ...NOTHING };
    for (const key of Object.keys(part) as (keyof typeof NOTHING)[])
      row[key] += part[key] ?? 0;
    rows.set(area, row);
  };
  for (const { area, minutes, later } of items)
    add(area, later ? { later: minutes } : { plan: minutes });
  for (const [area, { minutes, focus }] of areas)
    add(area, { actual: minutes, focus });
  const unknown = workouts.filter(({ state }) => state === 'unknown').length;
  if (unknown > 0) add('dir:gym', { unknown });
  const total = { ...NOTHING };
  for (const row of rows.values())
    for (const key of Object.keys(total) as (keyof typeof NOTHING)[])
      total[key] += row[key];
  return {
    rows: [...rows.values()].sort(
      (a, b) =>
        Math.max(b.plan + b.later, b.actual) -
        Math.max(a.plan + a.later, a.actual),
    ),
    total,
  };
}
