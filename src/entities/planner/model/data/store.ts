import { useSyncExternalStore } from 'react';
import {
  inDatabase,
  storedValue,
  toDay,
  uid,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { hideToast, showToast } from '@/shared/ui/index.ts';
import { examplePlanner } from './example.ts';
import { eventsBetween, type PlanChange } from './history.ts';
import { readPlanner } from './migrate.ts';
import { openedBetween } from '../growth/skills.ts';
import { startReview } from '../review/review.ts';
import type { Planner } from '../types.ts';

// null until the first change: then we show the example relative to today. Data
// that is there but was not read is another matter: see usePlannerProblem.
const store = storedValue<Planner | null>('data', (raw) => {
  const planner = readPlanner(raw);
  if (!planner && raw !== null) throw new Error('Not a planner');
  return planner;
});

export const PLANNER_KEY = store.key;

type Change = (planner: Planner) => Planner;

// One example per day for all components
let example: { today: string; planner: Planner } | undefined;
const exampleOn = (today: string): Planner => {
  if (example?.today !== today)
    example = { today, planner: examplePlanner(today) };
  return example.planner;
};

export const usePlanner = (today: string): Planner =>
  useStoredValue(store) ?? exampleOn(today);

// The plan on the screen: the stored one or the example
export const currentPlanner = () => store.get() ?? exampleOn(toDay(Date.now()));

// The plan another tab has stored, while the changes of this one are not
export const writtenPlanner = () =>
  store.written() ?? exampleOn(toDay(Date.now()));

// While the stored data cannot be read, the app shows a way out instead of the
// pages (src/app/Recovery.tsx), and nothing writes over the data.
export const usePlannerProblem = () =>
  useSyncExternalStore(store.subscribe, store.problem);

function save(planner: Planner | null): void {
  if (!store.problem()) store.set(planner);
}

/* The history of changes */

// Without a database the planner works as before, only with no history.
function record(before: Planner, after: Planner, undoes?: string) {
  const events = eventsBetween(before, after);
  if (events.length === 0) return undefined;
  const at = Date.now();
  const change: PlanChange = {
    id: uid(),
    at,
    day: toDay(at),
    where: window.location.pathname.slice(import.meta.env.BASE_URL.length),
    events,
    ...(undoes && { undoes }),
  };
  inDatabase('readwrite', (use) => {
    use('history').add(change);
    return undefined;
  }).catch(() => {});
  return change.id;
}

// Oldest first. Rejects if the browser does not keep the history.
export async function readHistory(): Promise<PlanChange[]> {
  const changes = await inDatabase<PlanChange[]>('readonly', (use) =>
    use('history').index('at').getAll(),
  );
  return changes ?? [];
}

// The last changes, newest first, without reading the rest
export async function readLatest(count: number): Promise<PlanChange[]> {
  const changes: PlanChange[] = [];
  await inDatabase('readonly', (use) => {
    const request = use('history').index('at').openCursor(null, 'prev');
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      changes.push(cursor.value as PlanChange);
      if (changes.length < count) cursor.continue();
    };
    return undefined;
  });
  return changes;
}

/* Changes of the plan */

// What was done and the skills it opened
function messageOf(before: Planner, after: Planner, done: string): string {
  const opened = openedBetween(before, after);
  return [done, opened.length > 0 && `Ready to start: ${opened.join(', ')}`]
    .filter(Boolean)
    .join('. ');
}

// Changes the planner and announces opened skills. `done` is an extra message.
export function changePlanner(change: Change, done = ''): void {
  const before = currentPlanner();
  const after = change(before);
  save(after);
  record(before, after);
  const text = messageOf(before, after, done);
  if (text) showToast(text);
}

// Removals and other changes that can be undone from the toast. Undoing puts the
// whole planner back, so the offer goes away with the next change: otherwise that
// change would be lost too.
export function changeWithUndo(change: Change, done: string): void {
  const stored = store.get();
  const before = currentPlanner();
  const after = change(before);
  save(after);
  const id = record(before, after);
  const stop = store.subscribe(() => {
    stop();
    hideToast();
  });
  showToast(messageOf(before, after, done), () => {
    save(stored);
    if (id) record(after, before, id);
  });
}

// Counts the week and opens a draft of its review. Without a history it goes by
// the plan alone, and says so.
export async function beginReview(monday: string): Promise<void> {
  const changes = await readHistory().catch(() => null);
  changePlanner((planner) => startReview(planner, changes, monday, Date.now()));
}
