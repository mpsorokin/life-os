// Единственное место, где приложение читает и пишет данные на устройстве.
// Позже за этим же видом (get, set, subscribe) встанет Supabase.
import { useSyncExternalStore } from 'react';

const PREFIX = 'planner:';

export interface StoredValue<T> {
  get: () => T;
  set: (value: T) => void;
  subscribe: (listener: () => void) => () => void;
}

// `parse` проверяет сохранённое: там могут быть данные старой версии или мусор.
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
  // Правка в другой вкладке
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
        // Память закрыта или заполнена: значение живёт до закрытия страницы.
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

// То же, но до закрытия страницы: открытое окно, сообщение внизу экрана.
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
