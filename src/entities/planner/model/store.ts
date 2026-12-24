import { storedValue, useStoredValue } from '@/shared/lib/index.ts';
import { examplePlanner } from './example.ts';
import type { Planner } from './types.ts';

const isRecord = (raw: unknown): raw is Record<string, unknown> =>
  typeof raw === 'object' && raw !== null && !Array.isArray(raw);

const isPlanner = (raw: unknown): raw is Planner =>
  isRecord(raw) &&
  ['tasks', 'habits', 'workouts'].every((key) => Array.isArray(raw[key])) &&
  ['marks', 'weights', 'steps'].every((key) => isRecord(raw[key]));

// null, пока ничего не меняли: тогда показываем пример от сегодняшнего дня.
const store = storedValue<Planner | null>('data', (raw) =>
  isPlanner(raw) ? raw : null,
);

export const usePlanner = (today: string): Planner =>
  useStoredValue(store) ?? examplePlanner(today);

export const changePlanner = (
  today: string,
  change: (planner: Planner) => Planner,
) => store.set(change(store.get() ?? examplePlanner(today)));
