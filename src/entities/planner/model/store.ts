import { storedValue, toDay, useStoredValue } from '@/shared/lib/index.ts';
import { hideToast, showToast } from '@/shared/ui/index.ts';
import { examplePlanner } from './example.ts';
import { readPlanner } from './migrate.ts';
import { openedBetween } from './skills.ts';
import type { Planner } from './types.ts';

// null until the first change: then we show the example relative to today.
const store = storedValue<Planner | null>('data', readPlanner);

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

const read = () => store.get() ?? exampleOn(toDay(new Date()));

// Changes the planner and announces opened skills. `done` is an extra message.
export function changePlanner(change: Change, done = ''): void {
  const before = read();
  const after = change(before);
  store.set(after);
  const opened = openedBetween(before, after);
  const text = [
    done,
    opened.length > 0 && `Ready to start: ${opened.join(', ')}`,
  ]
    .filter(Boolean)
    .join('. ');
  if (text) showToast(text);
}

// Removals and other changes that can be undone from the toast. Undoing puts the
// whole planner back, so the offer goes away with the next change: otherwise that
// change would be lost too.
export function changeWithUndo(change: Change, done: string): void {
  const before = store.get();
  store.set(change(read()));
  const stop = store.subscribe(() => {
    stop();
    hideToast();
  });
  showToast(done, () => store.set(before));
}
