// Where the plan is stored: one text in IndexedDB, written in one transaction with
// the queue of changed rows. The pages read it at once from memory, the database
// follows. If the browser has no database, the plan stays in localStorage, where it
// was until 0.17, and has no queue.
import {
  addKnown,
  inDatabase,
  isRecord,
  markConflict,
  markSaved,
  storedValue,
  planDay,
  uid,
  unsavedStore,
  without,
  writeText,
  writtenKeys,
  writtenText,
  type Snapshot,
  type StoredProblem,
  type StoredValue,
  type UseStore,
} from '@/shared/lib/index.ts';
import type { Planner } from '../types.ts';
import { examplePlanner, isExampleId } from './example.ts';
import { planText, readPlanner, withSets } from './migrate.ts';
import { withExercises } from '../growth/catalogue.ts';
import {
  applyRows,
  isNothing,
  rowsBetween,
  type RowChanges,
  type RowKey,
} from './rows.ts';

export const PLANNER_KEY = 'data';
// The plan of someone without an account. An account will get a database of its own.
const LOCAL = 'local';
const MOVED = 'moved'; // in `copies`: what was taken from localStorage, and when
const OPEN_MS = 5000; // Safari may never answer
const DAY_MS = 24 * 60 * 60_000;

// closed: the plan is in the database, and the browser does not open it
export type PlanProblem = StoredProblem | 'closed';

// One example per day for all components
let example: { today: string; planner: Planner } | undefined;
export const exampleOn = (today: string): Planner => {
  if (example?.today !== today)
    example = { today, planner: examplePlanner(today) };
  return example.planner;
};
const shown = (planner: Planner | null) =>
  planner ?? exampleOn(planDay(Date.now()));

/* What this tab knows */

interface Stored {
  text: string | null;
  planner: Planner | null; // null: nothing there, or it was not read
  problem: PlanProblem | null;
}

function readText(text: string | null): Stored {
  if (text === null) return { text, planner: null, problem: null };
  let raw: unknown;
  try {
    raw = JSON.parse(text);
  } catch {
    return { text, planner: null, problem: 'broken' };
  }
  try {
    const planner = readPlanner(raw);
    const problem = planner || raw === null ? null : 'unknown';
    return { text, planner, problem };
  } catch {
    return { text, planner: null, problem: 'unknown' };
  }
}

let place: 'database' | 'browser' = 'browser';
let seen = readText(null); // what was stored when this tab last looked
let current: Planner | null = null; // with the changes that are not stored yet
let theirs: Stored | null = null; // another tab wrote it, while this one could not

const listeners = new Set<() => void>();
const notify = () => {
  for (const listener of listeners) listener();
};
function take(stored: Stored): void {
  seen = stored;
  current = stored.planner;
  theirs = null;
}

/* Marks in localStorage */

// The plan is in the database: if that does not open, the plan is not gone.
const movedStore = storedValue('planMoved', (raw) => raw === true);
export const PLAN_MARKS = [movedStore.key];

// The database takes a moment, and the page may be closed in it. So a change is first
// noted here, at once, and the note goes away when the change is stored. What is left
// of a closed tab is added by another one or at the next start. One note for a tab.
const LATE = 'late:';
const LATE_MS = 1000; // a note this old was left by a tab that is gone
let tabId = ''; // given at the start

const isChanges = (raw: unknown): raw is RowChanges =>
  isRecord(raw) &&
  Array.isArray(raw.upsert) &&
  Array.isArray(raw.remove) &&
  isRecord(raw.order);

function changesIn(text: string | null): RowChanges | null {
  try {
    const raw: unknown = JSON.parse(text ?? 'null');
    if (!isChanges(raw)) return null;
    // A tab with an older version may have left it.
    const upsert = raw.upsert.map((row) =>
      row.table === 'workouts' ? { ...row, value: withSets(row.value) } : row,
    );
    return { ...raw, upsert };
  } catch {
    return null;
  }
}

// Not for a change that has no room: the user is asked to save a copy of it.
function noteLate(): void {
  const waits =
    current !== seen.planner &&
    !theirs &&
    !seen.problem &&
    !unsavedStore.get().includes(PLANNER_KEY);
  const key = LATE + tabId;
  try {
    const changes = waits && rowsBetween(shown(seen.planner), shown(current));
    if (changes) writeText(key, JSON.stringify(changes));
    else if (writtenText(key) !== null) writeText(key, null);
  } catch {
    // Without a note the change is still on its way to the database
  }
}

/* Writing */

interface Write {
  text: string | null;
  planner: Planner | null;
  changes: RowChanges;
}
type Decide = (stored: string | null) => Write | null;

const putPlan = (store: UseStore, text: string | null) =>
  text === null ? store('plan').delete(LOCAL) : store('plan').put(text, LOCAL);

const isMadeUp = ({ table, key: [first = ''] }: RowKey) =>
  table === 'settings' ? first === 'example' : isExampleId(first);

// One entry for a row, the last one, so the queue never outgrows the plan. An entry
// has an id of its own: sent twice, it is one change.
function enqueue(store: UseStore, changes: RowChanges): void {
  const at = Date.now();
  const put = (row: string[], part: { value: unknown } | { gone: true }) =>
    store('queue').put({ row, id: uid(), at, ...part });
  for (const row of changes.remove)
    if (!isMadeUp(row)) put([row.table, ...row.key], { gone: true });
  for (const row of changes.upsert)
    if (!isMadeUp(row)) put([row.table, ...row.key], { value: row.value });
  for (const [list, ids] of Object.entries(changes.order))
    put(['order', list], { value: ids.filter((id) => !isExampleId(id)) });
}

// All or nothing. Null: what is stored cannot be read, so nothing is written over it.
async function write(decide: Decide): Promise<Write | null> {
  if (place === 'browser') {
    const done = decide(writtenText(PLANNER_KEY));
    if (done) writeText(PLANNER_KEY, done.text);
    return done;
  }
  const result: { done: Write | null } = { done: null };
  await inDatabase('readwrite', (store) => {
    const request = store('plan').get(LOCAL) as IDBRequest<string | undefined>;
    request.onsuccess = () => {
      result.done = decide(request.result ?? null);
      if (!result.done) return;
      putPlan(store, result.done.text);
      enqueue(store, result.done.changes);
    };
    return undefined;
  });
  if (!movedStore.get()) movedStore.set(true);
  return result.done;
}

// If another tab was faster, this change goes on top of its version.
const decideOn =
  (before: Stored, after: Planner | null): Decide =>
  (stored) => {
    const changes = rowsBetween(shown(before.planner), shown(after));
    if (stored === before.text)
      return { text: after && planText(after), planner: after, changes };
    const now = readText(stored);
    if (now.problem) return null;
    const planner = applyRows(shown(now.planner), changes);
    return { text: planText(planner), planner, changes };
  };

async function writeChanges(): Promise<boolean> {
  while (current !== seen.planner && !seen.problem && !theirs) {
    const after = current;
    let done: Write | null;
    try {
      done = await write(decideOn(seen, after));
    } catch {
      if (current !== after) continue; // a newer change gets a try of its own
      markSaved(PLANNER_KEY, false);
      noteLate();
      return false;
    }
    if (!done) {
      seen = { ...seen, problem: 'unknown' };
      notify();
      return false;
    }
    const { text, planner } = done;
    const later =
      current === after ? null : rowsBetween(shown(after), shown(current));
    seen = { text, planner, problem: null };
    if (planner !== after) {
      current = later ? applyRows(shown(planner), later) : planner;
      notify();
    }
    markSaved(PLANNER_KEY, true);
    noteLate();
    channel?.postMessage('changed');
  }
  return !theirs && !seen.problem;
}

// One at a time. What is changed meanwhile goes with the next round.
let writing: Promise<boolean> | undefined;
const flush = () =>
  (writing ??= (async () => {
    await Promise.resolve(); // `writing` is set before it is cleared
    try {
      return await writeChanges();
    } finally {
      writing = undefined;
    }
  })());

/* Other tabs */

let channel: BroadcastChannel | undefined;

const readStored = async (): Promise<string | null> =>
  place === 'browser'
    ? writtenText(PLANNER_KEY)
    : ((await inDatabase<string | undefined>('readonly', (store) =>
        store('plan').get(LOCAL),
      )) ?? null);

async function lookAgain(): Promise<void> {
  if (seen.problem === 'closed') return;
  while (writing) await writing;
  let text: string | null;
  try {
    text = await readStored();
  } catch {
    return;
  }
  // A change made meanwhile compares by itself.
  if (writing || text === (theirs ?? seen).text) return;
  if (unsavedStore.get().includes(PLANNER_KEY)) {
    const same = text === (current && planText(current));
    if (same) {
      seen = { text, planner: current, problem: null };
      markSaved(PLANNER_KEY, true);
    }
    theirs = same ? null : readText(text);
    markConflict(PLANNER_KEY, !same);
    return;
  }
  take(readText(text));
  notify();
}

function listen(): void {
  if (typeof BroadcastChannel !== 'undefined') {
    channel = new BroadcastChannel('life-os-plan');
    channel.addEventListener('message', () => void lookAgain());
  }
  window.addEventListener('storage', ({ key, newValue }) => {
    const isPlan = key === null || key.endsWith(`:${PLANNER_KEY}`);
    if (place === 'browser' && isPlan) void lookAgain();
    if (key?.includes(`:${LATE}`) && newValue !== null)
      setTimeout(() => void addLate([key.slice(key.indexOf(LATE))]), LATE_MS);
  });
  window.addEventListener('pageshow', ({ persisted }) => {
    if (persisted) void lookAgain(); // it has heard nothing while it was put away
  });
}

/* For the app */

export const planStore: StoredValue<Planner | null> & {
  problem: () => PlanProblem | null;
  written: () => Planner | null;
} = {
  get: () => current,
  // The answer is about the changes before this one: the database takes its time.
  set: (value) => {
    current = value;
    noteLate();
    void flush();
    notify();
    return !unsavedStore.get().includes(PLANNER_KEY);
  },
  subscribe: (listener) => {
    listeners.add(listener);
    return () => listeners.delete(listener);
  },
  problem: () => seen.problem,
  written: () => (theirs ?? seen).planner,
};

export const isPlanApart = () => place === 'database';

addKnown({
  key: PLANNER_KEY,
  text: () =>
    current === seen.planner ? seen.text : current && planText(current),
  // Over the version of another tab only if the user has chosen this one
  write: async () => {
    const other = theirs;
    if (other) {
      seen = { ...other, problem: null };
      theirs = null;
    }
    const done = await flush();
    if (!done) theirs = other;
    return done;
  },
  forget: () => {
    if (place === 'browser') take(readText(writtenText(PLANNER_KEY)));
    else if (theirs) take(theirs);
  },
  notify,
  isApart: isPlanApart,
});

/* The start */

interface Moved {
  at: number;
  text: string;
}
interface Found {
  text: string | null;
  moved: Moved | null;
}

async function readFound(): Promise<Found> {
  const found: Found = { text: null, moved: null };
  await inDatabase('readonly', (store) => {
    const text = store('plan').get(LOCAL) as IDBRequest<string | undefined>;
    text.onsuccess = () => (found.text = text.result ?? null);
    const moved = store('copies').get(MOVED) as IDBRequest<Moved | undefined>;
    moved.onsuccess = () => (found.moved = moved.result ?? null);
    return undefined;
  });
  return found;
}

const inTime = <T>(work: Promise<T>): Promise<T> =>
  Promise.race([
    work,
    new Promise<never>((_, reject) => {
      setTimeout(() => reject(new Error('No answer')), OPEN_MS);
    }),
  ]);

// Copies the plan from localStorage and reads it back. The text is the same to a
// letter, and so are its entries and links. Null: it stays where it is.
async function move(text: string): Promise<Found | null> {
  try {
    await inDatabase('readwrite', (store) => {
      const there = store('plan').count(LOCAL);
      there.onsuccess = () => {
        if (there.result > 0) return; // another tab has moved it just now
        putPlan(store, text);
        store('copies').put({ at: Date.now(), text } satisfies Moved, MOVED);
      };
      return undefined;
    });
    const found = await readFound();
    return found.moved?.text === text ? found : null;
  } catch {
    return null;
  }
}

// The old text stays in localStorage for a day after the move. A tab with an older
// version of the app may still write there: its changes go into the plan too.
async function followOld(old: string | null, found: Found): Promise<Found> {
  const { moved } = found;
  if (!moved) return found;
  if (old !== null && old !== moved.text) {
    const [was, now] = [readText(moved.text), readText(old)];
    if (was.problem || now.problem) return found;
    const changes = rowsBetween(shown(was.planner), shown(now.planner));
    const result = { ...found, moved: { ...moved, text: old } };
    await inDatabase('readwrite', (store) => {
      const request = store('plan').get(LOCAL) as IDBRequest<
        string | undefined
      >;
      request.onsuccess = () => {
        const there = readText(request.result ?? null);
        if (there.problem) return;
        const planner = applyRows(shown(there.planner), changes);
        result.text = planText(planner);
        putPlan(store, result.text);
        enqueue(store, changes);
        store('copies').put(result.moved, MOVED);
      };
      return undefined;
    });
    return result;
  }
  if (old !== null && Date.now() - moved.at < DAY_MS) return found;
  writeText(PLANNER_KEY, null);
  await inDatabase('readwrite', (store) => {
    store('copies').delete(MOVED);
    return undefined;
  });
  return { ...found, moved: null };
}

async function findPlan(): Promise<void> {
  const old = writtenText(PLANNER_KEY);
  const asked = readFound();
  let found: Found | null;
  try {
    found = await inTime(asked);
  } catch {
    if (!movedStore.get()) return take(readText(old));
    place = 'database';
    take({ text: null, planner: null, problem: 'closed' });
    // The answer may still come, for example after the computer wakes up.
    void asked.then(start).then(notify, () => {});
    return;
  }
  if (found.text !== null || found.moved)
    found = await followOld(old, found).catch(() => found);
  else if (old !== null) found = readText(old).problem ? null : await move(old);
  if (!found) return take(readText(old)); // as before, until the next start
  place = 'database';
  take(readText(found.text));
  if (found.text !== null && !movedStore.get()) movedStore.set(true);
}

// Adds what closed tabs have left. A note that is gone meanwhile was not left.
async function addLate(keys: string[]): Promise<void> {
  if (seen.problem || theirs) return;
  const notes = keys.map((key) => ({ key, text: writtenText(key) }));
  const before = shown(current);
  const after = withExercises(
    notes.reduce((plan, { text }) => {
      const changes = changesIn(text);
      return changes ? applyRows(plan, changes) : plan;
    }, before),
  );
  if (!isNothing(rowsBetween(before, after))) planStore.set(after);
  if (!(await flush())) return;
  for (const { key, text } of notes)
    if (text !== null && writtenText(key) === text) writeText(key, null);
}

async function start(): Promise<void> {
  await findPlan();
  await addLate(writtenKeys(LATE));
}

// Called once, before the first screen
export async function openPlan(): Promise<void> {
  tabId = uid();
  listen();
  try {
    await start();
  } catch {
    // localStorage is blocked: the plan lives until the page is closed
  }
}

/* A change that is stored or not made */

// changed: the plan is no longer the one that the change was made on
export type Outcome = 'stored' | 'changed' | 'failed';

async function writeOn(before: Planner, after: Planner): Promise<Outcome> {
  const { text } = seen;
  const done = await write((stored) =>
    stored === text
      ? {
          text: planText(after),
          planner: after,
          changes: rowsBetween(before, after),
        }
      : null,
  );
  if (!done) return 'changed';
  // Something may have changed on the page while it was written.
  const later = current === before ? null : rowsBetween(before, shown(current));
  seen = { text: done.text, planner: after, problem: null };
  current = later ? applyRows(after, later) : after;
  return 'stored';
}

// For a change that must not stay half done, such as an import. The pages see it only
// once it is stored, and it is never put on top of what another tab has written.
export async function storeOrNothing(
  before: Planner,
  after: Planner,
): Promise<Outcome> {
  // First what waits for its turn or for room
  do if (!(await flush())) return 'failed';
  while (writing);
  if (current !== before) return 'changed';
  const work = (async (): Promise<Outcome> => {
    await Promise.resolve(); // `writing` is set before it is cleared
    try {
      return await writeOn(before, after);
    } catch {
      return 'failed'; // the transaction has left everything as it was
    } finally {
      writing = undefined;
    }
  })();
  writing = work.then((outcome) => outcome === 'stored');
  const outcome = await work;
  if (outcome === 'changed') await lookAgain();
  if (outcome === 'stored') {
    notify();
    channel?.postMessage('changed');
  }
  // Only if something waits: an idle round would miss a change made right after this.
  if (current !== seen.planner) void flush();
  noteLate();
  return outcome;
}

/* Another plan in place of the whole one */

// `also` goes into the same transaction. The queue starts anew: after this the first
// sync has to compare everything. Rejects if nothing was replaced.
export async function replacePlan(
  text: string | null,
  also: (store: UseStore) => void = () => {},
): Promise<void> {
  await writing;
  await inDatabase('readwrite', (store) => {
    putPlan(store, text);
    store('queue').clear();
    store('copies').delete(MOVED);
    also(store);
    return undefined;
  });
  place = 'database';
  take(readText(text));
  markConflict(PLANNER_KEY, false);
  markSaved(PLANNER_KEY, true);
  noteLate();
  channel?.postMessage('changed');
  notify();
}

// What localStorage holds next to a plan in the database
export const besidePlan = (values: Snapshot): Snapshot => ({
  ...Object.keys(values)
    .filter((key) => key.startsWith(LATE))
    .concat(PLANNER_KEY, PLAN_MARKS)
    .reduce(without, values),
  ...(values[PLANNER_KEY] !== undefined && { [movedStore.key]: 'true' }),
});
