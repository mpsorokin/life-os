// The plan as rows of a database: what one change has to write and delete there.
// The queue for the sync is made of them (planStore.ts), and a change is put on top
// of what another tab has stored meanwhile.
import { isSame } from '@/shared/lib/index.ts';
import type { Planner } from '../types.ts';
import { mergeValues } from './merge.ts';

// What each part of the plan is made of. A new part does not compile until it is here:
// without it changes of the part would be lost when two tabs meet.
//   list: things with an id
//   day: one value for a day or, for the top three, for a week
//   habit: one value for a habit on a day
//   setting: one value for the whole plan
const PARTS = {
  tasks: 'list',
  events: 'list',
  repeats: 'list',
  habits: 'list',
  workouts: 'list',
  exercises: 'list',
  trees: 'list',
  goals: 'list',
  lessons: 'list',
  interviews: 'list',
  focus: 'list',
  projects: 'list',
  time: 'list',
  invoices: 'list',
  countdowns: 'list',
  reviews: 'list',
  templates: 'list',
  workoutTemplates: 'list',
  imports: 'list',
  ingredients: 'list',
  foodLogs: 'list',
  meals: 'list',
  weights: 'day',
  notes: 'day',
  priorities: 'day',
  dayStarts: 'day',
  foodTargets: 'day',
  marks: 'habit',
  habitDays: 'habit',
  workoutGoal: 'setting',
  example: 'setting',
} as const satisfies Record<
  keyof Planner,
  'list' | 'day' | 'habit' | 'setting'
>;

type Parts = typeof PARTS;
type PartOf<Kind> = {
  [Part in keyof Parts]: Parts[Part] extends Kind ? Part : never;
}[keyof Parts];
const partsOf = <Kind extends Parts[keyof Parts]>(kind: Kind) =>
  (Object.keys(PARTS) as (keyof Parts)[]).filter(
    (part): part is PartOf<Kind> => PARTS[part] === kind,
  );

type List = PartOf<'list'>;
export const LISTS = partsOf('list');
export const BY_DAY = partsOf('day');
export const BY_HABIT = partsOf('habit');
const SETTINGS = partsOf('setting');

// Rows that hold the progress of many things. Two tabs may change different ones, so such
// a row is merged with the one that is there and does not take its place.
const MERGED: ReadonlySet<string> = new Set<List>([
  'trees',
  'lessons',
  'interviews',
]);

export interface RowKey {
  table: List | PartOf<'day'> | PartOf<'habit'> | 'settings';
  key: string[]; // an id, a day, a day and a habit
}
export interface Row extends RowKey {
  value: unknown;
  was?: unknown; // of a merged row: what it was changed from
}

export interface RowChanges {
  upsert: Row[];
  remove: RowKey[];
  // The ids of a list in their new order. The order is not in the rows, and dragging
  // a card changes only it. A new row at the end needs no mention.
  order: Partial<Record<List, string[]>>;
}

type Values = ReadonlyMap<string, unknown>;

const byId = (list: readonly { id: string }[]): Values =>
  new Map(list.map((item) => [item.id, item]));

// The new order, or null if it is the old one with the new rows at the end
function newOrder(old: Values, now: Values): string[] | null {
  const ids = [...now.keys()];
  const expected = [
    ...[...old.keys()].filter((id) => now.has(id)),
    ...ids.filter((id) => !old.has(id)),
  ];
  return ids.every((id, i) => id === expected[i]) ? null : ids;
}

// A change never edits the plan in place, so most rows are the same objects and are
// passed over at once: this runs on every change, over all the years of the plan. Some
// lists are made anew with the same content, so the rest is compared as text.
export function rowsBetween(before: Planner, after: Planner): RowChanges {
  const changes: RowChanges = { upsert: [], remove: [], order: {} };
  const compare = (
    table: RowKey['table'],
    old: Values,
    now: Values,
    keyOf = (name: string) => [name],
  ) => {
    for (const [name, value] of now) {
      const was = old.get(name);
      if (was === value || (old.has(name) && isSame(was, value))) continue;
      changes.upsert.push({
        table,
        key: keyOf(name),
        value,
        ...(MERGED.has(table) && was !== undefined && { was }),
      });
    }
    for (const name of old.keys())
      if (!now.has(name)) changes.remove.push({ table, key: keyOf(name) });
  };
  const valuesOf = (
    record: Readonly<Record<string, unknown>> | undefined,
  ): Values => new Map(Object.entries(record ?? {}));

  for (const list of LISTS) {
    if (before[list] === after[list]) continue;
    const [old, now] = [byId(before[list]), byId(after[list])];
    compare(list, old, now);
    const ids = newOrder(old, now);
    if (ids) changes.order[list] = ids;
  }
  for (const table of BY_DAY)
    if (before[table] !== after[table])
      compare(table, valuesOf(before[table]), valuesOf(after[table]));
  for (const table of BY_HABIT) {
    if (before[table] === after[table]) continue;
    for (const day of new Set([
      ...Object.keys(before[table]),
      ...Object.keys(after[table]),
    ])) {
      const [old, now] = [before[table][day], after[table][day]];
      if (old !== now)
        compare(table, valuesOf(old), valuesOf(now), (habit) => [day, habit]);
    }
  }
  const settingsOf = (planner: Planner): Values =>
    new Map(SETTINGS.map((name) => [name, planner[name]]));
  compare('settings', settingsOf(before), settingsOf(after));
  return changes;
}

export const isNothing = ({ upsert, remove, order }: RowChanges) =>
  upsert.length + remove.length + Object.keys(order).length === 0;

// Rows that the order does not name stay behind the ones they stood behind.
function inOrder<T extends { id: string }>(rows: T[], ids: string[]): T[] {
  const place = new Map(ids.map((id, i) => [id, i]));
  let last = -1;
  return rows
    .map((row) => ({ row, at: (last = place.get(row.id) ?? last) }))
    .sort((a, b) => a.at - b.at)
    .map(({ row }) => row);
}

// Puts the changes into any version of the plan. Done twice, it gives the same.
export function applyRows(planner: Planner, changes: RowChanges): Planner {
  const next = { ...planner } as unknown as Record<string, unknown>;
  const steps = [
    ...changes.remove.map((row) => ({
      ...row,
      gone: true,
      value: undefined,
      was: undefined,
    })),
    ...changes.upsert.map((row) => ({ ...row, gone: false })),
  ];
  const lists = new Map<List, Map<string, unknown>>();
  const isList = (table: RowKey['table']): table is List =>
    LISTS.some((list) => list === table);
  for (const { table, key, gone, value, was } of steps) {
    const [first = '', second = ''] = key;
    if (table === 'settings') {
      if (!gone) next[first] = value;
    } else if (isList(table)) {
      const rows =
        lists.get(table) ??
        new Map<string, unknown>(planner[table].map((row) => [row.id, row]));
      lists.set(table, rows);
      if (gone) rows.delete(first);
      else
        rows.set(
          first,
          MERGED.has(table) && rows.has(first)
            ? mergeValues(was, value, rows.get(first))
            : value,
        );
    } else {
      const days = { ...(next[table] as Record<string, unknown>) };
      const inside = BY_HABIT.some((name) => name === table);
      const day = inside
        ? { ...(days[first] as Record<string, unknown> | undefined) }
        : days;
      const name = inside ? second : first;
      if (gone) delete day[name];
      else day[name] = value;
      if (inside) days[first] = day;
      if (inside && Object.keys(day).length === 0) delete days[first];
      next[table] = days;
    }
  }
  for (const [list, rows] of lists) next[list] = [...rows.values()];
  for (const list of LISTS) {
    const ids = changes.order[list];
    if (ids) next[list] = inOrder(next[list] as { id: string }[], ids);
  }
  return next as unknown as Planner;
}
