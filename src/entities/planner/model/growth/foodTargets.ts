// Targets of a day, set by hand. Each change holds from its day until the next one, so a
// new target does not touch the days before it.
import type { FoodTargets, Planner } from '../types.ts';

export const NO_TARGETS: FoodTargets = {
  kcal: null,
  protein: null,
  fat: null,
  carbs: null,
};

export const hasTargets = (targets: FoodTargets) =>
  Object.values(targets).some((value) => value !== null);

// The last change first
export const targetChanges = (planner: Planner): [string, FoodTargets][] =>
  Object.entries(planner.foodTargets).sort(([a], [b]) => (a < b ? 1 : -1));

export const targetsOn = (planner: Planner, day: string): FoodTargets =>
  targetChanges(planner).find(([from]) => from <= day)?.[1] ?? NO_TARGETS;

// Without a single number it says that there are no targets from that day on.
export const setTargets = (
  planner: Planner,
  from: string,
  targets: FoodTargets,
): Planner => ({
  ...planner,
  foodTargets: { ...planner.foodTargets, [from]: targets },
});

export const removeTargets = (planner: Planner, from: string): Planner => ({
  ...planner,
  foodTargets: Object.fromEntries(
    Object.entries(planner.foodTargets).filter(([day]) => day !== from),
  ),
});
