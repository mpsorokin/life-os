// The only place where the app reads and writes data on the device.
// Later Supabase goes behind the same interface (get, set, subscribe).
import { useSyncExternalStore } from 'react';

const PREFIX = 'planner:';

export interface StoredValue<T> {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
}

// `parse` validates what is stored: it may be old-version data or garbage.
export function storedValue<T>(
  key: string,
  parse: (raw: unknown) => T,
): StoredValue<T> {
  const fullKey = PREFIX + key;
  const listeners = new Set<() => void>();
  let current: { value: T } | undefined;

  const read = (): T => {
    try {
      return parse(JSON.parse(localStorage.getItem(fullKey) ?? 'null'));
    } catch {
      return parse(null);
    }
  };
  const notify = () => {
    for (const listener of listeners) listener();
  };
  // A change made in another tab
  const onStorage = (event: StorageEvent) => {
    if (event.key !== fullKey && event.key !== null) return;
    current = undefined;
    notify();
  };

  return {
    get: () => (current ??= { value: read() }).value,
    set: (value) => {
      current = { value };
      try {
        localStorage.setItem(fullKey, JSON.stringify(value));
      } catch {
        // Storage is blocked or full: the value lives until the page is closed.
      }
      notify();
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

// How much the planner takes on the device. Browsers count two bytes a character.
export function storedBytes(): number {
  try {
    return Object.keys(localStorage)
      .filter((key) => key.startsWith(PREFIX))
      .reduce(
        (sum, key) =>
          sum + 2 * (key.length + (localStorage.getItem(key)?.length ?? 0)),
        0,
      );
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
    },
    subscribe: (listener) => {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}

export const useStoredValue = <T>(stored: StoredValue<T>): T =>
  useSyncExternalStore(stored.subscribe, stored.get);
