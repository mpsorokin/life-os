// The plan as rows of a database: what one change has to write and delete there.
// For the sync with Supabase, see docs/PLAN.md. Nothing in the app uses it yet.
import { isSame } from '@/shared/lib/index.ts';
import type { Planner } from '../types.ts';

// Lists of things with an id
const LISTS = [
  'tasks',
  'repeats',
  'habits',
  'workouts',
  'trees',
  'goals',
  'focus',
  'projects',
  'time',
  'invoices',
  'countdowns',
  'reviews',
] as const;
// One value for a day or, for the top three, for a week
const BY_DAY = ['weights', 'notes', 'priorities'] as const;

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
  // The order of a list is not in its rows, and dragging a card changes only it.
  reordered: List[];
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
}

const nameOf = ({ table, key }: RowKey) => JSON.stringify([table, ...key]);

const rowMap = (planner: Planner, other: Planner) =>
  new Map([...rowsOf(planner, other)].map((row) => [nameOf(row), row]));

function isReordered(before: Planner, after: Planner, list: List): boolean {
  if (before[list] === after[list]) return false;
  const ids = (planner: Planner) => planner[list].map(({ id }) => id);
  const old = new Set(ids(before));
  const now = new Set(ids(after));
  const left = [...old].filter((id) => now.has(id));
  return [...now].filter((id) => old.has(id)).some((id, i) => id !== left[i]);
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
    reordered: LISTS.filter((list) => isReordered(before, after, list)),
  };
}
