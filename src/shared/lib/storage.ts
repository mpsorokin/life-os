// The only place where the app reads and writes small data on the device. The plan
// and what grows without limit live in database.ts, with the same interface for the
// pages (get, set, subscribe).
import { useSyncExternalStore } from 'react';

const PREFIX = 'planner:';

export interface StoredValue<T> {
  get: () => T;
  set: (value: T) => boolean; // false: not written, the value lives in this tab
  subscribe: (listener: () => void) => () => void;
}

// Why the stored value was not read: it is not JSON, or `parse` did not take it
export type StoredProblem = 'broken' | 'unknown';

export interface DeviceValue<T> extends StoredValue<T> {
  key: string;
  parse: (raw: unknown) => T;
  problem: () => StoredProblem | null;
  written: () => T; // what is on the device, even if this tab has another value
}

// Keys of the values that could not be written. They are lost with the tab.
export const unsavedStore = memoryValue<string[]>([]);

export function markSaved(key: string, saved: boolean): void {
  const others = unsavedStore.get().filter((other) => other !== key);
  if (saved && others.length === unsavedStore.get().length) return;
  unsavedStore.set(saved ? others : [...others, key]);
}

// Those of them that another tab has written meanwhile. Nothing is written over
// that version until the user chooses one of the two.
export const conflictStore = memoryValue<string[]>([]);

export function markConflict(key: string, there: boolean): void {
  const others = conflictStore.get().filter((other) => other !== key);
  if (!there && others.length === conflictStore.get().length) return;
  conflictStore.set(there ? [...others, key] : others);
}

export interface KnownValue {
  key: string;
  text: () => string | null; // null: there is nothing
  write: () => boolean | Promise<boolean>; // what this tab has. False: no room
  forget: () => void; // takes what is stored in place of what this tab has
  notify: () => void;
  // Not in localStorage: replaceAll leaves it alone
  isApart?: () => boolean;
}

// All values of the app, to read and replace them together
const known = new Set<KnownValue>();
export const addKnown = (value: KnownValue) => void known.add(value);

// The stored text of one value, past its checks
export const writtenKeys = (start: string) =>
  Object.keys(localStorage)
    .filter((key) => key.startsWith(PREFIX + start))
    .map((key) => key.slice(PREFIX.length));
export const writtenText = (key: string) => localStorage.getItem(PREFIX + key);
export const writeText = (key: string, text: string | null) =>
  text === null
    ? localStorage.removeItem(PREFIX + key)
    : localStorage.setItem(PREFIX + key, text);

// There is room again: writes what did not fit before.
function writeUnsaved(): void {
  const waiting = unsavedStore
    .get()
    .filter((key) => !conflictStore.get().includes(key));
  for (const { key, write } of known)
    if (waiting.includes(key) && write() === true) markSaved(key, true);
}

// Ends the conflicts with what this tab has, or with what the other one wrote.
// False: there is still no room for the values of this tab, so nothing is settled.
export async function settleConflicts(
  keep: 'this' | 'other',
): Promise<boolean> {
  for (const { key, write, forget, notify } of known) {
    if (!conflictStore.get().includes(key)) continue;
    if (keep === 'other') forget();
    else if (!(await write())) continue;
    markConflict(key, false);
    markSaved(key, true);
    notify();
  }
  return conflictStore.get().length === 0;
}

export const storedKeys = () => [...new Set([...known].map(({ key }) => key))];

// `parse` validates what is stored: it may be old-version data or garbage. It
// throws if the data must not be taken for an empty place.
export function storedValue<T>(
  key: string,
  parse: (raw: unknown) => T,
): DeviceValue<T> {
  const fullKey = PREFIX + key;
  const listeners = new Set<() => void>();
  let current: { value: T; problem: StoredProblem | null } | undefined;

  const read = (): NonNullable<typeof current> => {
    let raw: unknown;
    try {
      raw = JSON.parse(localStorage.getItem(fullKey) ?? 'null');
    } catch (error) {
      // Anything but a syntax error means that the storage is blocked.
      const problem = error instanceof SyntaxError ? 'broken' : null;
      return { value: parse(null), problem };
    }
    try {
      return { value: parse(raw), problem: null };
    } catch {
      return { value: parse(null), problem: 'unknown' };
    }
  };
  const get = () => (current ??= read()).value;
  const notify = () => {
    for (const listener of listeners) listener();
  };
  // A change made in another tab. It does not push out what only this tab has.
  const onStorage = (event: StorageEvent) => {
    if (event.key !== fullKey && event.key !== null) return;
    if (current && unsavedStore.get().includes(key)) {
      const same = localStorage.getItem(fullKey) === JSON.stringify(get());
      markConflict(key, !same);
      if (same) markSaved(key, true);
      return;
    }
    current = undefined;
    notify();
  };
  addKnown({
    key,
    text: () => JSON.stringify(get()),
    write: () => {
      try {
        localStorage.setItem(fullKey, JSON.stringify(get()));
        return true;
      } catch {
        return false;
      }
    },
    forget: () => {
      current = undefined;
    },
    notify,
  });

  return {
    key,
    parse,
    get,
    problem: () => (current ??= read()).problem,
    written: () => read().value,
    set: (value) => {
      current = { value, problem: null };
      let saved = !conflictStore.get().includes(key);
      try {
        if (saved) localStorage.setItem(fullKey, JSON.stringify(value));
      } catch {
        // Storage is blocked or full: the value lives until the page is closed.
        saved = false;
      }
      markSaved(key, saved);
      if (saved) writeUnsaved();
      notify();
      return saved;
    },
    subscribe: (listener) => {
      if (listeners.size === 0) window.addEventListener('storage', onStorage);
      listeners.add(listener);
      return () => {
        listeners.delete(listener);
        if (listeners.size === 0)
          window.removeEventListener('storage', onStorage);
      };
    },
  };
}

/* Everything at once: a restore, a removal */

// Key without the prefix → the text as it is stored
export type Snapshot = Record<string, string>;

export const without = (values: Snapshot, name: string): Snapshot =>
  Object.fromEntries(Object.entries(values).filter(([key]) => key !== name));

const writtenNow = (): Snapshot =>
  Object.fromEntries(
    Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .map((key) => [
        key.slice(PREFIX.length),
        localStorage.getItem(key) ?? 'null',
      ]),
  );

const isApart = (value: KnownValue) => value.isApart?.() ?? false;

// What is on the device, with the changes that did not fit there
export function readAll(): Snapshot {
  const unsaved = unsavedStore.get();
  const values = writtenNow();
  for (const value of known) {
    if (!isApart(value) && !unsaved.includes(value.key)) continue;
    const text = value.text();
    if (text === null) delete values[value.key];
    else values[value.key] = text;
  }
  return values;
}

// Leaves exactly these values in localStorage. If they do not fit, puts everything
// back and throws.
export function replaceAll(next: Snapshot): void {
  const before = writtenNow();
  const drop = (keys: string[]) => {
    for (const key of keys) localStorage.removeItem(PREFIX + key);
  };
  const write = (values: Snapshot) => {
    for (const [key, text] of Object.entries(values))
      localStorage.setItem(PREFIX + key, text);
  };
  try {
    drop(Object.keys(before).filter((key) => !Object.hasOwn(next, key)));
    write(next);
  } catch (error) {
    // Room first, so that the old values fit for sure
    drop([...Object.keys(before), ...Object.keys(next)]);
    write(before);
    throw error;
  }
  const apart = [...known].filter(isApart).map(({ key }) => key);
  const here = [...known].filter((value) => !isApart(value));
  unsavedStore.set(unsavedStore.get().filter((key) => apart.includes(key)));
  conflictStore.set(conflictStore.get().filter((key) => apart.includes(key)));
  for (const value of here) value.forget();
  for (const value of here) value.notify();
}

// How much the planner takes on the device. Browsers count two bytes a character.
export function storedBytes(): number {
  try {
    const texts = [
      ...Object.entries(writtenNow()).map(([key, text]) => PREFIX + key + text),
      ...[...known].filter(isApart).map((value) => value.text() ?? ''),
    ];
    return texts.reduce((sum, text) => sum + 2 * text.length, 0);
  } catch {
    return 0; // storage is blocked
  }
}

// The same, but only until the page is closed: an open dialog, a toast.
export function memoryValue<T>(initial: T): StoredValue<T> {
  const listeners = new Set<() => void>();
  let current = initial;
  return {
    get: () => current,
    set: (value) => {
      current = value;
      for (const listener of listeners) listener();
      return true;
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useStoredValue = <T>(stored: StoredValue<T>): T =>
  useSyncExternalStore(stored.subscribe, stored.get);
