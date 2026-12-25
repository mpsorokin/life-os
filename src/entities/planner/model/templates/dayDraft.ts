// A day by a template: where everything goes around what is planned already. The
// draft is worked out anew on every change of the choices, and nothing is stored
// until it is applied. Places are counted in real moments, like free time.
import {
  clockOf,
  dayWindow,
  minuteIn,
  momentAt,
  mondayOf,
  toDay,
  withoutSpans,
} from '@/shared/lib/index.ts';
import { removeTask, saveTask, tasksOn } from '../planner.ts';
import {
  eventDay,
  eventEntries,
  eventSpan,
  removeEvent,
  saveEvent,
} from '../tasks/events.ts';
import {
  MINUTE,
  onGrid,
  takenAround,
  taskSlot,
  type FreeRules,
  type Slot,
  type Taken,
} from '../tasks/freeTime.ts';
import { repeatOf } from '../tasks/repeats.ts';
import { atMinute, minutesOf, spanOf, type Span } from '../tasks/schedule.ts';
import type {
  CalendarEvent,
  DayTemplate,
  Origin,
  Planner,
  Task,
  TemplateItem,
} from '../types.ts';
import { minuteOn } from './templates.ts';

// Part of an item with a place in the day
export interface Part {
  start: number; // minutes from the midnight of the day
  minutes: number;
}

// What the user has chosen for an item instead of its rule
export interface ItemEdit {
  off?: boolean; // leave it out
  minutes?: number;
  parts?: Part[]; // placed by hand. Empty: it gets no hour at all
  rest?: 'week' | 'list'; // where what has no hour goes, not set: nowhere
}

export interface DayPlan {
  day: string;
  start: number; // minutes from midnight
  until: number; // the end of the day, may be after the next midnight
  edits: Record<string, ItemEdit>;
}

export interface DraftPart extends Part {
  was: string | null; // the entry that goes here, null: a new one
  same: boolean; // it is here already
}

export interface DraftRow {
  item: TemplateItem;
  state:
    | 'placed' // has a place, or a part of it has
    | 'kept' // made before and changed or begun since: it stays as it is
    | 'there' // the day has the same thing already
    | 'series' // its repeating task comes on this day
    | 'absent' // it does not come on this day
    | 'off'; // left out by the user
  minutes: number; // how much of it there is to place
  parts: DraftPart[];
  missing: number; // minutes without an hour
  rest: 'week' | 'list' | null; // where they go
  restWas: string | null; // the entry that goes there
  wanted: number | null; // where the rule puts it, null: anywhere
  because: string | null; // what stands there
  byHand: boolean;
}

// What the day has already and the template does not touch
export interface Standing extends Span {
  id: string;
  title: string;
  source: Task | CalendarEvent;
  kind: TemplateItem['kind'];
}

export interface DayDraft {
  rows: DraftRow[]; // in the order of the template
  standing: Standing[]; // earliest first
  untimed: Task[]; // tasks of the day without an hour
  gone: string[]; // entries of the template that are not needed any more
  added: number;
  changed: number;
  missing: number; // minutes that have no hour and are not sent anywhere
  free: number; // minutes that stay free until the end of the day
}

// Puts one part of an item where the user wants it. The other parts stay where they
// are shown, and what has no hour is still missing.
export function withPart(
  { item, minutes, missing, parts }: DraftRow,
  edit: ItemEdit = {},
  index: number,
  part: Part,
): ItemEdit {
  const next = parts.map(({ start, minutes: length }, i) =>
    i === index ? part : { start, minutes: length },
  );
  // Some of it may be done already, that is not among the parts.
  const done = (edit.minutes ?? item.minutes) - minutes;
  return {
    ...edit,
    parts: next,
    minutes: done + missing + next.reduce((sum, p) => sum + p.minutes, 0),
  };
}

/* What was made before */

type Made =
  | { id: string; origin: Origin; task: Task; event?: undefined }
  | { id: string; origin: Origin; event: CalendarEvent; task?: undefined };

const NO_HOUR = 1e6; // behind everything that has one

function madeFrom(planner: Planner, template: string, day: string): Made[] {
  const isOurs = (origin: Origin | undefined): origin is Origin =>
    origin?.template === template && origin.day === day;
  return [
    ...planner.tasks.flatMap((task) =>
      isOurs(task.origin) ? [{ id: task.id, origin: task.origin, task }] : [],
    ),
    ...planner.events.flatMap((event) =>
      isOurs(event.origin)
        ? [{ id: event.id, origin: event.origin, event }]
        : [],
    ),
  ].sort((a, b) => (a.origin.at ?? NO_HOUR) - (b.origin.at ?? NO_HOUR));
}

// Where an entry stands in the plan of a day, null: elsewhere or without an hour
function spanIn({ task, event }: Made, day: string): Span | null {
  if (task) return task.date === day ? spanOf(task) : null;
  return eventDay(event) === day ? eventSpan(event, day) : null;
}

// Begun, done, placed by hand or moved since: it is the user's now.
function isKept(planner: Planner, made: Made): boolean {
  const { origin, task } = made;
  if (origin.byHand) return true;
  if (
    task &&
    (task.done ||
      task.doing ||
      planner.time.some((entry) => entry.task === task.id))
  )
    return true;
  const span = spanIn(made, origin.day);
  if (!span)
    return (
      origin.at !== null || (task !== undefined && task.date !== origin.day)
    );
  return span.start !== origin.at || span.end - span.start !== origin.minutes;
}

/* Placing */

interface Job {
  item: TemplateItem;
  edit: ItemEdit;
  need: number; // minutes to place
  loose: Made[]; // its entries that may move
}

interface Placed {
  slots: Slot[];
  missing: number;
  wanted: number | null; // moments here
  because: string | null;
}

const lengthIn = (slots: Slot[]) =>
  slots.reduce((sum, { start, end }) => sum + (end - start) / MINUTE, 0);

// What is firmer goes first: an hour on the clock, then one from the start. What only
// follows something or fits anywhere goes around them.
const rankOf = ({ item: { when, optional } }: Job) =>
  when.kind === 'free'
    ? optional
      ? 6
      : 5
    : when.kind === 'previous'
      ? 4
      : (when.kind === 'clock' ? 0 : 1) + (optional ? 2 : 0);

interface Field {
  day: string;
  open: Slot; // from the start of the day to its end
  now: number;
  rules: FreeRules;
  taken: Taken[];
}

// The places of all jobs. Those named in `last` get what is left by the others.
function arrange(
  items: TemplateItem[],
  jobs: Map<string, Job>,
  ends: Map<string, number>, // of the items that have a place already
  { day, open, now, rules, taken }: Field,
  last: string[],
): Map<string, Placed> {
  const { buffer, step, shortest } = rules;
  const placed = new Map<string, Placed>();
  const busy = [...taken];
  const minuteOfStart = minuteIn(day, open.start);
  const onDay = (time: string) => momentAt(day, minuteOn(time, minuteOfStart));

  const put = ({ item }: Job, place: Placed) => {
    placed.set(item.id, place);
    for (const slot of place.slots)
      if (slot.end > slot.start) busy.push({ ...slot, title: item.title });
  };

  // The end of the nearest item before this one that has a place
  const endBefore = (item: TemplateItem): number | null => {
    for (let i = items.indexOf(item) - 1; i >= 0; i--) {
      const before = items[i];
      if (!before) break;
      const job = jobs.get(before.id);
      if (job && !placed.has(before.id)) {
        if (last.includes(before.id)) continue;
        place(job);
      }
      const end =
        placed.get(before.id)?.slots.at(-1)?.end ?? ends.get(before.id);
      if (end !== undefined) return end;
    }
    return null;
  };

  const wantedOf = (item: TemplateItem, gap: number): number | null => {
    const { when } = item;
    if (when.kind === 'clock') return onDay(when.time);
    if (when.kind === 'start') return open.start + when.after * MINUTE;
    if (when.kind === 'free') return null;
    const end = endBefore(item);
    return end === null
      ? open.start + when.after * MINUTE
      : end + Math.max(when.after, gap) * MINUTE;
  };

  const place = (job: Job): void => {
    const { item, need } = job;
    if (placed.has(item.id)) return;
    const gap = Math.max(buffer, item.pause ?? 0);
    const wanted = wantedOf(item, gap);
    const from = wanted ?? onGrid(Math.max(open.start, now), step);
    // A reminder takes no time, so nothing can be in its way.
    if (item.kind === 'reminder') {
      const start = Math.max(from, open.start);
      put(job, {
        slots: [{ start, end: start }],
        missing: 0,
        wanted,
        because: null,
      });
      return;
    }
    const until = item.to ? onDay(item.to) : open.end;
    const allowed = {
      start: Math.max(open.start, item.from ? onDay(item.from) : open.start),
      end: Math.min(open.end, until),
    };
    const kept = busy.map(({ title, start, end }) => ({
      title,
      start: start - buffer * MINUTE,
      end: end + gap * MINUTE,
    }));
    const length = need * MINUTE;
    const slots: Slot[] = [];
    let left = length;
    for (const window of withoutSpans([allowed], kept)) {
      if (left <= 0) break;
      const start = window.start <= from ? from : onGrid(window.start, step);
      const room = window.end - start;
      if (room >= left) {
        slots.push({ start, end: start + left });
        left = 0;
      } else if (item.split && room >= shortest * MINUTE) {
        // No crumb is left for the next window.
        const crumb = shortest * MINUTE - (left - room);
        const part =
          crumb > 0 && room - crumb >= shortest * MINUTE ? room - crumb : room;
        slots.push({ start, end: start + part });
        left -= part;
      }
    }
    const isMoved = wanted !== null && slots[0]?.start !== wanted;
    put(job, {
      slots,
      missing: Math.round(left / MINUTE),
      wanted,
      because: isMoved
        ? (kept.find((b) => b.start < wanted + length && b.end > wanted)
            ?.title ?? null)
        : null,
    });
  };

  const all = [...jobs.values()];
  for (const job of all)
    if (job.edit.parts) {
      const slots = job.edit.parts.map(({ start, minutes }) => {
        const moment = momentAt(day, start);
        return { start: moment, end: moment + minutes * MINUTE };
      });
      put(job, {
        slots,
        missing: Math.max(0, job.need - lengthIn(slots)),
        wanted: null,
        because: null,
      });
    }
  const anchor = ({ item: { when } }: Job) =>
    when.kind === 'clock'
      ? onDay(when.time)
      : when.kind === 'start'
        ? open.start + when.after * MINUTE
        : 0;
  const order = all
    .map((job, i) => ({ job, i }))
    .sort(
      (a, b) =>
        rankOf(a.job) - rankOf(b.job) ||
        anchor(a.job) - anchor(b.job) ||
        a.i - b.i,
    )
    .map(({ job }) => job);
  for (const job of order) if (!last.includes(job.item.id)) place(job);
  for (const job of order) place(job);
  return placed;
}

// Optional items give up their places, the last one first, while something that has
// to be done does not fit and it helps.
function bestOf(
  jobs: Map<string, Job>,
  arrangeWith: (last: string[]) => Map<string, Placed>,
) {
  const lacking = (places: Map<string, Placed>) =>
    [...jobs.values()]
      .filter(({ item, edit }) => !item.optional && !edit.parts)
      .reduce((sum, { item }) => sum + (places.get(item.id)?.missing ?? 0), 0);
  let best = arrangeWith([]);
  const last: string[] = [];
  for (const { item, edit } of [...jobs.values()].reverse()) {
    if (lacking(best) === 0) break;
    if (!item.optional || edit.parts) continue;
    last.push(item.id);
    const next = arrangeWith([...last]);
    if (lacking(next) < lacking(best)) best = next;
  }
  return best;
}

/* The draft */

const sameTitle = (a: string, b: string) =>
  a.trim().toLowerCase() === b.trim().toLowerCase();

export function draftDay(
  planner: Planner,
  template: DayTemplate,
  { day, start, until, edits }: DayPlan,
  rules: FreeRules,
  now: number,
): DayDraft {
  const open = { start: momentAt(day, start), end: momentAt(day, until) };
  const made = madeFrom(planner, template.id, day);
  const known = new Set(template.items.map(({ id }) => id));
  // An entry of an item that the template no longer has is left alone.
  const loose = new Set(
    made
      .filter((one) => known.has(one.origin.item) && !isKept(planner, one))
      .map(({ id }) => id),
  );
  const rest: Planner = {
    ...planner,
    tasks: planner.tasks.filter(({ id }) => !loose.has(id)),
    events: planner.events.filter(({ id }) => !loose.has(id)),
  };

  const tasks = tasksOn(rest, day);
  const standing: Standing[] = [
    ...tasks.flatMap((task) => {
      const span = spanOf(task);
      const { id, title } = task;
      return span
        ? [{ id, title, source: task, kind: 'task' as const, ...span }]
        : [];
    }),
    ...eventEntries(rest, day, {
      start: dayWindow().start,
      end: Math.max(dayWindow().end, until),
    }).map(({ event, ...entry }) => ({
      id: entry.id,
      title: entry.title,
      start: entry.start,
      end: entry.end,
      source: event,
      kind: event.kind,
    })),
  ].sort((a, b) => a.start - b.start || a.end - b.end);

  const running = planner.time.find(({ end }) => end === null);
  const taken: Taken[] = [
    ...takenAround(rest, day, (task) => !task.done),
    // What is done has taken its time only up to now: the rest of it is free again.
    ...tasks
      .filter((task) => task.done)
      .flatMap(taskSlot)
      .map((slot) => ({ ...slot, end: Math.min(slot.end, now) }))
      .filter((slot) => slot.end > slot.start),
    ...(running && running.start < now
      ? [{ title: 'the running timer', start: running.start, end: now }]
      : []),
  ];

  const settled = new Map<string, DraftRow['state']>();
  const ends = new Map<string, number>();
  const jobs = new Map<string, Job>();
  const twins = new Set<string>(); // each stands for one item only
  const endOf = (spans: (Span | null | undefined)[]) =>
    Math.max(...spans.flatMap((span) => (span ? [span.end] : [])));
  const settle = (
    item: TemplateItem,
    state: DraftRow['state'],
    spans: (Span | null | undefined)[] = [],
  ) => {
    settled.set(item.id, state);
    const end = endOf(spans);
    if (Number.isFinite(end)) ends.set(item.id, momentAt(day, end));
  };

  for (const item of template.items) {
    const edit = edits[item.id] ?? {};
    const own = made.filter(({ origin }) => origin.item === item.id);
    const kept = own.filter(({ id }) => !loose.has(id));
    const spans = kept.map((one) => spanIn(one, day));
    if (item.repeat) {
      const come = tasks.find(
        (task) => repeatOf(planner, task.id)?.id === item.repeat,
      );
      settle(item, come ? 'series' : 'absent', [come && spanOf(come)]);
      continue;
    }
    if (own.length > 0 && kept.length === own.length) {
      settle(item, 'kept', spans);
      continue;
    }
    if (edit.off) {
      settle(item, 'off', spans);
      continue;
    }
    // The same thing at the same time, written down apart from the template
    const { when } = item;
    const at =
      when.kind === 'clock'
        ? minuteOn(when.time, start)
        : when.kind === 'start'
          ? start + when.after
          : null;
    const twin =
      own.length === 0 && when.kind !== 'previous'
        ? standing.find(
            (one) =>
              !twins.has(one.id) &&
              !one.source.origin &&
              sameTitle(one.title, item.title) &&
              (at === null || one.start === at),
          )
        : undefined;
    if (twin) {
      twins.add(twin.id);
      settle(item, 'there', [twin]);
      continue;
    }
    const need =
      (edit.minutes ?? item.minutes) -
      kept.reduce((sum, { origin }) => sum + origin.minutes, 0);
    jobs.set(item.id, {
      item,
      edit,
      need: Math.max(0, need),
      loose: own.filter(({ id }) => loose.has(id)),
    });
  }

  const field: Field = { day, open, now, rules, taken };
  const places = bestOf(jobs, (last) =>
    arrange(template.items, jobs, ends, field, last),
  );

  const gone: string[] = [];
  const rows = template.items.map((item): DraftRow => {
    const job = jobs.get(item.id);
    const place = places.get(item.id);
    if (!job || !place) {
      const state = settled.get(item.id) ?? 'absent';
      if (state === 'off')
        gone.push(
          ...made
            .filter((o) => o.origin.item === item.id && loose.has(o.id))
            .map(({ id }) => id),
        );
      return {
        ...{ item, state, minutes: item.minutes, parts: [], missing: 0 },
        ...{ rest: null, restWas: null, wanted: null, because: null },
        byHand: false,
      };
    }
    const { edit } = job;
    const free = [...job.loose];
    const parts = place.slots.map((slot): DraftPart => {
      const part = {
        start: minuteIn(day, slot.start),
        minutes: Math.round((slot.end - slot.start) / MINUTE),
      };
      const one = free.shift();
      const old = one && spanIn(one, day);
      return {
        ...part,
        was: one?.id ?? null,
        same: old?.start === part.start && old.end - old.start === part.minutes,
      };
    });
    const { missing } = place;
    // A task that was there does not disappear for want of room: it stays without an
    // hour. An event cannot, so it goes.
    const left = missing > 0 && free[0]?.task ? free.shift() : undefined;
    gone.push(...free.map(({ id }) => id));
    return {
      item,
      state: 'placed',
      minutes: job.need,
      parts,
      missing,
      rest:
        missing > 0 && item.kind === 'task'
          ? (edit.rest ?? (left ? 'list' : null))
          : null,
      restWas: left?.id ?? null,
      wanted: place.wanted === null ? null : minuteIn(day, place.wanted),
      because: place.because,
      byHand: Boolean(edit.parts ?? edit.minutes),
    };
  });

  const busy = [
    ...taken,
    ...[...places.values()].flatMap(({ slots }) => slots),
  ].map(({ start: from, end }) => ({
    start: from - rules.buffer * MINUTE,
    end: end + rules.buffer * MINUTE,
  }));
  const isLeftSame = ({ rest: to, restWas, missing }: DraftRow) => {
    const task = planner.tasks.find(({ id }) => id === restWas);
    return (
      to === 'list' &&
      task !== undefined &&
      task.time === null &&
      minutesOf(task) === missing
    );
  };
  return {
    rows,
    standing,
    untimed: tasks.filter((task) => !task.time),
    gone,
    added: rows.reduce(
      (sum, row) =>
        sum +
        row.parts.filter(({ was }) => was === null).length +
        Number(row.rest !== null && row.restWas === null),
      0,
    ),
    changed: rows.reduce(
      (sum, row) =>
        sum +
        row.parts.filter(({ was, same }) => was !== null && !same).length +
        Number(row.restWas !== null && !isLeftSame(row)),
      0,
    ),
    missing: rows.reduce((sum, row) => sum + (row.rest ? 0 : row.missing), 0),
    free: Math.round(
      lengthIn(
        withoutSpans(
          [{ start: Math.max(open.start, now), end: open.end }],
          busy,
        ),
      ),
    ),
  };
}

/* Into the plan */

const asTask = (item: TemplateItem, id: string, created: string): Task => ({
  id,
  title: item.title,
  date: null,
  time: null,
  dir: item.dir,
  done: false,
  created,
  ...(item.project && { project: item.project }),
});

// Puts the draft into the plan. Of the entries made before only the place and the
// length change: a new title or project of the user stays.
export function applyDay(
  planner: Planner,
  template: DayTemplate,
  plan: DayPlan,
  rules: FreeRules,
  now: number,
  made: { newId: () => string; created: string },
): Planner {
  const { day } = plan;
  const draft = draftDay(planner, template, plan, rules, now);
  let next = draft.gone.reduce(
    (p, id) => removeEvent(removeTask(p, id), id),
    planner,
  );
  let hasMain = tasksOn(next, day).some((task) => task.main);

  for (const { item, parts, missing, rest, restWas, byHand } of draft.rows) {
    const originOf = (
      at: number | null,
      minutes: number,
      chosen: boolean,
    ): Origin => ({
      ...{ template: template.id, item: item.id, day, at, minutes },
      ...(chosen && { byHand: true }),
    });
    for (const { start, minutes, was, same } of parts) {
      if (same && !byHand) continue;
      const origin = originOf(start, minutes, byHand);
      if (item.kind === 'task') {
        const known = next.tasks.find(({ id }) => id === was);
        const main = !known && item.main && !hasMain;
        hasMain ||= Boolean(main);
        next = saveTask(next, {
          ...(known ?? asTask(item, made.newId(), made.created)),
          ...{ date: day, week: undefined, night: undefined },
          ...atMinute(start),
          ...{ minutes, origin },
          ...(main && { main: true }),
        });
        continue;
      }
      const from = momentAt(day, start);
      const to = from + minutes * MINUTE;
      const known = next.events.find(({ id }) => id === was);
      next = saveEvent(next, {
        ...(known ?? {
          id: made.newId(),
          kind: item.kind,
          title: item.title,
          dir: item.dir,
          ...(item.project && { project: item.project }),
        }),
        date: toDay(from),
        time: clockOf(from),
        end:
          item.kind === 'reminder'
            ? null
            : { date: toDay(to), time: clockOf(to) },
        origin,
      });
    }
    if (!rest) continue;
    const known = next.tasks.find(({ id }) => id === restWas);
    const chosen = Boolean(plan.edits[item.id]?.rest);
    next = saveTask(next, {
      ...(known ?? asTask(item, made.newId(), made.created)),
      ...(rest === 'week'
        ? { date: null, week: mondayOf(day), main: false }
        : { date: day, week: undefined }),
      ...{ time: null, night: undefined, minutes: missing },
      origin: originOf(null, missing, chosen),
    });
  }
  return {
    ...next,
    dayStarts: {
      ...next.dayStarts,
      [day]: {
        template: template.id,
        start: plan.start,
        until: plan.until,
        off: template.items.flatMap(({ id }) =>
          plan.edits[id]?.off ? [id] : [],
        ),
      },
    },
  };
}

// The choices of the last time, if the day was started with this template
export const editsOf = (
  planner: Planner,
  day: string,
  template: string,
): Record<string, ItemEdit> => {
  const last = planner.dayStarts[day];
  return last?.template === template
    ? Object.fromEntries(last.off.map((id) => [id, { off: true }]))
    : {};
};
