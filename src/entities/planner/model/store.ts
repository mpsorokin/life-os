import { storedValue, toDay, useStoredValue } from '@/shared/lib/index.ts';
import { showToast } from '@/shared/ui/index.ts';
import { examplePlanner } from './example.ts';
import { readPlanner } from './migrate.ts';
import { openedBetween } from './skills.ts';
import type { Planner } from './types.ts';

// null, пока ничего не меняли: тогда показываем пример от сегодняшнего дня.
const store = storedValue<Planner | null>('data', readPlanner);

type Change = (planner: Planner) => Planner;

export const usePlanner = (today: string): Planner =>
  useStoredValue(store) ?? examplePlanner(today);

const read = () => store.get() ?? examplePlanner(toDay(new Date()));

// Меняет планер и говорит, какие навыки открылись. `done` — что сказать ещё.
export function changePlanner(change: Change, done = ''): void {
  const before = read();
  const after = change(before);
  store.set(after);
  const opened = openedBetween(before, after);
  const text = [done, opened.length > 0 && `Открылось: ${opened.join(', ')}`]
    .filter(Boolean)
    .join('. ');
  if (text) showToast(text);
}

// Удаление и другие правки, которые можно вернуть из сообщения внизу
export function changeWithUndo(change: Change, done: string): void {
  const before = store.get();
  store.set(change(read()));
  showToast(done, () => store.set(before));
}
