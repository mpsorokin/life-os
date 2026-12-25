// The plan as rows of a database: what one change has to write and delete there.
// The queue for the sync is made of them (planStore.ts), and a change is put on top
// of what another tab has stored meanwhile.
import { isSame } from '@/shared/lib/index.ts';
import type { Planner } from '../types.ts';

// Lists of things with an id
const LISTS = [
  'tasks',
  'events',
  'repeats',
  'habits',
  'workouts',
  'exercises',
  'trees',
  'goals',
  'focus',
  'projects',
  'time',
  'invoices',
  'countdowns',
  'reviews',
  'templates',
  'workoutTemplates',
  'imports',
] as const;
// One value for a day or, for the top three, for a week
const BY_DAY = ['weights', 'notes', 'priorities', 'dayStarts'] as const;

type List = (typeof LISTS)[number];

export interface RowKey {
  table: List | (typeof BY_DAY)[number] | 'marks' | 'settings';
  key: string[]; // an id, a day, a day and a habit for a mark
}
export interface Row extends RowKey {
  value: unknown;
}

export interface RowChanges {
  upsert: Row[];
  remove: RowKey[];
  // The ids of a list in their new order. The order is not in the rows, and dragging
  // a card changes only it. A new row at the end needs no mention.
  order: Partial<Record<List, string[]>>;
}

// Without the parts that `other` shares: nothing has changed in them.
function* rowsOf(planner: Planner, other: Planner): Generator<Row> {
  for (const table of LISTS)
    if (planner[table] !== other[table])
      for (const value of planner[table])
        yield { table, key: [value.id], value };
  for (const table of BY_DAY)
    if (planner[table] !== other[table])
      for (const [day, value] of Object.entries(planner[table]))
        yield { table, key: [day], value };
  if (planner.marks !== other.marks)
    for (const [day, marks] of Object.entries(planner.marks))
      for (const [habit, value] of Object.entries(marks))
        yield { table: 'marks', key: [day, habit], value };
  yield { table: 'settings', key: ['workoutGoal'], value: planner.workoutGoal };
  yield { table: 'settings', key: ['example'], value: planner.example };
}

const nameOf = ({ table, key }: RowKey) => JSON.stringify([table, ...key]);

const rowMap = (planner: Planner, other: Planner) =>
  new Map([...rowsOf(planner, other)].map((row) => [nameOf(row), row]));

// The new order, or null if it is the old one with the new rows at the end
function newOrder(before: Planner, after: Planner, list: List) {
  if (before[list] === after[list]) return null;
  const now = after[list].map(({ id }) => id);
  const left = new Set(now);
  const old = new Set(before[list].map(({ id }) => id));
  const expected = [
    ...[...old].filter((id) => left.has(id)),
    ...now.filter((id) => !old.has(id)),
  ];
  return isSame(now, expected) ? null : now;
}

// A change never edits the plan in place, so most rows are the same objects. Some
// lists are made anew with the same content.
const isUnchanged = (old: Row | undefined, now: Row) =>
  old !== undefined &&
  (old.value === now.value || isSame(old.value, now.value));

export function rowsBetween(before: Planner, after: Planner): RowChanges {
  const old = rowMap(before, after);
  const now = rowMap(after, before);
  return {
    upsert: [...now].flatMap(([name, row]) =>
      isUnchanged(old.get(name), row) ? [] : [row],
    ),
    remove: [...old].flatMap(([name, { table, key }]) =>
      now.has(name) ? [] : [{ table, key }],
    ),
    order: Object.fromEntries(
      LISTS.flatMap((list) => {
        const ids = newOrder(before, after, list);
        return ids ? [[list, ids]] : [];
      }),
    ),
  };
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
    ...changes.remove.map((row) => ({ ...row, gone: true, value: undefined })),
    ...changes.upsert.map((row) => ({ ...row, gone: false })),
  ];
  const lists = new Map<List, Map<string, unknown>>();
  const isList = (table: RowKey['table']): table is List =>
    LISTS.some((list) => list === table);
  for (const { table, key, gone, value } of steps) {
    const [first = '', second = ''] = key;
    if (table === 'settings') {
      if (!gone) next[first] = value;
    } else if (isList(table)) {
      const rows =
        lists.get(table) ??
        new Map<string, unknown>(planner[table].map((row) => [row.id, row]));
      lists.set(table, rows);
      if (gone) rows.delete(first);
      else rows.set(first, value);
    } else {
      const days = { ...(next[table] as Record<string, unknown>) };
      const inside = table === 'marks';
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
