import { useSyncExternalStore } from 'react';
import {
  inDatabase,
  planDay,
  uid,
  useStoredValue,
} from '@/shared/lib/index.ts';
import { hideToast, showToast } from '@/shared/ui/index.ts';
import { eventsBetween, type PlanChange } from './history.ts';
import { exampleOn, planStore, storeOrNothing } from './planStore.ts';
import { courseStore, withoutCourse } from '../growth/course.ts';
import { syncCourse } from '../growth/courseProgress.ts';
import { openedBetween } from '../growth/skills.ts';
import { startReview } from '../review/review.ts';
import type { Planner } from '../types.ts';

type Change = (planner: Planner) => Planner;

// Nothing is stored until the first change: then we show the example relative to
// today. Data that is there but was not read is another matter: see usePlannerProblem.
export const useWholePlanner = (today: string): Planner =>
  useStoredValue(planStore) ?? exampleOn(today);

// What the pages show: without the course if the settings hide it. It is not the plan
// that is stored, so a change made on it with changeOrNothing needs the whole one.
export function usePlanner(today: string): Planner {
  const planner = useWholePlanner(today);
  return useStoredValue(courseStore).plan ? planner : withoutCourse(planner);
}

// The plan on the screen: the stored one or the example
export const currentPlanner = () =>
  planStore.get() ?? exampleOn(planDay(Date.now()));

// The plan another tab has stored, while the changes of this one are not
export const writtenPlanner = () =>
  planStore.written() ?? exampleOn(planDay(Date.now()));

// While the stored data cannot be read, the app shows a way out instead of the
// pages (src/app/Recovery.tsx), and nothing writes over the data.
export const usePlannerProblem = () =>
  useSyncExternalStore(planStore.subscribe, planStore.problem);

function save(planner: Planner | null, record?: PlanChange): void {
  if (!planStore.problem()) planStore.change(planner, record);
}

/* The history of changes */

// Stored together with the change it tells of. Undefined: nothing worth telling
function recordOf(
  before: Planner,
  after: Planner,
  undoes?: string,
): PlanChange | undefined {
  const events = eventsBetween(before, after);
  if (events.length === 0) return undefined;
  const at = Date.now();
  return {
    id: uid(),
    at,
    day: planDay(at),
    where: window.location.pathname.slice(import.meta.env.BASE_URL.length),
    events,
    ...(undoes && { undoes }),
  };
}

// Those that could not be stored yet: the plan on the page has their changes.
async function notStored(): Promise<PlanChange[]> {
  await planStore.settled();
  return planStore.waiting();
}
const without = (changes: PlanChange[], others: PlanChange[]) =>
  changes.filter(({ id }) => !others.some((other) => other.id === id));

// Oldest first. Rejects if the browser does not keep the history.
export async function readHistory(): Promise<PlanChange[]> {
  const waiting = await notStored();
  const stored =
    (await inDatabase<PlanChange[]>(['history'], 'readonly', (use) =>
      use('history').index('at').getAll(),
    )) ?? [];
  return [...stored, ...without(waiting, stored)];
}

// The last changes, newest first, without reading the rest
export async function readLatest(count: number): Promise<PlanChange[]> {
  const waiting = await notStored();
  const changes: PlanChange[] = [];
  await inDatabase(['history'], 'readonly', (use) => {
    const request = use('history').index('at').openCursor(null, 'prev');
    request.onsuccess = () => {
      const cursor = request.result;
      if (!cursor) return;
      changes.push(cursor.value as PlanChange);
      if (changes.length < count) cursor.continue();
    };
    return undefined;
  });
  return [...without(waiting, changes).reverse(), ...changes].slice(0, count);
}

/* Changes of the plan */

// The steps of the course and the days of its lessons are kept the same.
const made = (before: Planner, change: Change) =>
  syncCourse(before, change(before), planDay(Date.now()));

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
  const after = made(before, change);
  save(after, recordOf(before, after));
  const text = messageOf(before, after, done);
  if (text) showToast(text);
}

// A change made on `before` that has to be stored at once or not at all. What came of
// it is for the page to say.
export const changeOrNothing = (before: Planner, after: Planner) =>
  storeOrNothing(before, after, recordOf(before, after));

// Removals and other changes that can be undone from the toast. Undoing puts the
// whole planner back, so the offer goes away with the next change: otherwise that
// change would be lost too.
export function changeWithUndo(change: Change, done: string): void {
  const stored = planStore.get();
  const before = currentPlanner();
  const after = made(before, change);
  const record = recordOf(before, after);
  save(after, record);
  const stop = planStore.subscribe(() => {
    stop();
    hideToast();
  });
  showToast(messageOf(before, after, done), () => {
    save(stored, record && recordOf(after, before, record.id));
  });
}

// Counts the week and opens a draft of its review. Without a history it goes by
// the plan alone, and says so.
export async function beginReview(monday: string): Promise<void> {
  const changes = await readHistory().catch(() => null);
  changePlanner((planner) => startReview(planner, changes, monday, Date.now()));
}
