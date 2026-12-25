import { useState, type SubmitEvent } from 'react';
import { uid } from '@/shared/lib/index.ts';
import { changePlanner, changeWithUndo } from './store.ts';
import type { Planner } from '../types.ts';

// What is being edited. Without an id it is not saved yet.
export type Draft<T extends { id: string }> = Omit<T, 'id'> & { id?: string };

type Change = (planner: Planner) => Planner;

interface Rules<D> {
  isReady: (value: D) => boolean;
  save: (value: D, id: string) => Change;
  remove: (id: string) => Change;
  removed: string; // what the toast says after that
  onSaved?: (id: string) => void;
  onClose: () => void;
}

// The part all editors share: a copy that changes field by field, saving under a
// new or the old id, and a removal that can be undone.
export function useEditor<D extends { id?: string }>(
  draft: D | (() => D),
  rules: Rules<D>,
) {
  const [value, setValue] = useState<D>(draft);
  const { id } = value;
  const ready = rules.isReady(value);
  return {
    value,
    patch: (change: Partial<D>) => setValue({ ...value, ...change }),
    ready,
    submit: (event: SubmitEvent) => {
      event.preventDefault();
      if (!ready) return;
      const saved = id ?? uid();
      changePlanner(rules.save(value, saved));
      rules.onSaved?.(saved);
      rules.onClose();
    },
    remove:
      id === undefined
        ? undefined
        : () => {
            changeWithUndo(rules.remove(id), rules.removed);
            rules.onClose();
          },
  };
}
