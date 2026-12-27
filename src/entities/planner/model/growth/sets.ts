// The sets of a workout. What counts as done is decided only here (doneSets).
import { builtInId } from './catalogue.ts';
import type {
  ExerciseDefinition,
  Workout,
  WorkoutItem,
  WorkoutSet,
} from '../types.ts';

export const doneSets = (item: WorkoutItem | undefined): WorkoutSet[] =>
  item?.sets.filter(({ completed }) => completed) ?? [];

// Reps are enough, a weight is not needed.
export const isFilled = ({ reps }: WorkoutSet) =>
  Number.isInteger(reps) && Number(reps) >= 1;

// Nothing is left to do in it
export const isItemDone = ({ sets }: WorkoutItem) =>
  sets.length > 0 && sets.every(({ completed }) => completed);

// Reps are whole numbers from 1 to 999, null is anything else.
export function parseReps(text: string): number | null {
  const clean = text.trim();
  return /^\d{1,3}$/.test(clean) ? Number(clean) || null : null;
}

export const emptySet = (id: string): WorkoutSet => ({
  id,
  reps: null,
  loadKg: null,
  completed: false,
});

// Sets of one weight. The ids are those that a workout stored before the weights and
// the catalogue gets (migrate.ts).
export const itemOf = (
  id: string,
  exercise: string,
  reps: (number | null)[],
  loadKg: number | null = null,
): WorkoutItem => ({
  id,
  exerciseId: builtInId(exercise),
  exercise,
  sets: reps.map((n, i) => ({
    id: `${id}-${i}`,
    reps: n,
    loadKg,
    completed: n !== null,
  })),
});

export const newItem = (
  id: string,
  { id: exerciseId, name }: Pick<ExerciseDefinition, 'id' | 'name'>,
): WorkoutItem => ({ ...itemOf(id, name, [null, null, null]), exerciseId });

// A set without reps cannot stay done.
export function editSet(
  set: WorkoutSet,
  patch: Partial<Omit<WorkoutSet, 'id'>>,
): WorkoutSet {
  const next = { ...set, ...patch };
  return { ...next, completed: next.completed && isFilled(next) };
}

// Only what was done: no other sets and no exercises without a set
export const doneItems = ({ items }: Workout): WorkoutItem[] =>
  items
    .map((item) => ({ ...item, sets: doneSets(item) }))
    .filter(({ sets }) => sets.length > 0);

export const markFilled = (workout: Workout): Workout => ({
  ...workout,
  items: workout.items.map((item) => ({
    ...item,
    sets: item.sets.map((set) =>
      isFilled(set) ? editSet(set, { completed: true }) : set,
    ),
  })),
});

// Something was done, or will be once it is marked
export const canFinish = (workout: Workout) =>
  doneItems(markFilled(workout)).length > 0;

export interface OpenSet {
  exercise: string;
  number: number; // its place among the sets, from 1
  set: WorkoutSet;
}

// What finishing would leave out: sets with reps but no mark, and empty ones
export function openSets({ items }: Workout) {
  const open = items.flatMap(({ exercise, sets }) =>
    sets.flatMap((set, i): OpenSet[] =>
      set.completed ? [] : [{ exercise, number: i + 1, set }],
    ),
  );
  return {
    filled: open.filter(({ set }) => isFilled(set)),
    empty: open.filter(({ set }) => !isFilled(set)),
  };
}

export interface Totals {
  volumeKg: number; // reps × weight, only of the sets with a known weight
  weighed: number; // how many sets that is
  otherReps: number; // reps of the sets without a weight
  unclear: number; // sets that are left out: what their weight means is not known
}

// Reps × weight, in kilograms. Which sets have a weight to count is decided before.
export const volumeOf = (sets: Pick<WorkoutSet, 'reps' | 'loadKg'>[]) =>
  Math.round(
    sets.reduce(
      (sum, { reps, loadKg }) => sum + (reps ?? 0) * (loadKg ?? 0),
      0,
    ) * 100,
  ) / 100;

export function totalsOf(workout: Workout): Totals {
  const totals = { otherReps: 0, unclear: 0 };
  const known: WorkoutSet[] = [];
  for (const { sets, loadUnclear } of doneItems(workout))
    for (const set of sets)
      if (set.loadKg === null) totals.otherReps += set.reps ?? 0;
      else if (loadUnclear) totals.unclear++;
      else known.push(set);
  return { ...totals, volumeKg: volumeOf(known), weighed: known.length };
}

const isUntouched = ({ reps, loadKg, completed }: WorkoutSet) =>
  !completed && reps === null && loadKg === null;

// Fills an empty set with one of last time, as something to change: it is not marked as
// done, and what was typed stays. A weight that nobody has explained is not taken over:
// here it would count.
export function fillFromLast(
  set: WorkoutSet,
  previous: WorkoutItem | undefined,
  index: number,
): WorkoutSet {
  const last = doneSets(previous)[index];
  if (!last || !isUntouched(set)) return set;
  return {
    ...set,
    reps: last.reps,
    loadKg: previous?.loadUnclear ? null : last.loadKg,
  };
}

// The same for the whole exercise. Sets that are missing are added.
export function copyLastTime(
  sets: WorkoutSet[],
  previous: WorkoutItem,
  ids: string[], // for the sets that are added, one for each of last time
): WorkoutSet[] {
  const length = Math.max(sets.length, doneSets(previous).length);
  return Array.from({ length }, (_, i) =>
    fillFromLast(sets[i] ?? emptySet(ids[i] ?? ''), previous, i),
  );
}

// A little more than last time, for each set. Null if it is too early for that: a set has
// no target, or one of last time was missed, lighter than planned or without a weight.
export function heavierLoads(
  sets: WorkoutSet[],
  previous: WorkoutItem | undefined,
  stepKg: number,
): number[] | null {
  if (sets.length === 0 || !previous || previous.loadUnclear) return null;
  const last = doneSets(previous);
  const loads = sets.flatMap(({ target }, i) => {
    const { reps, loadKg } = last[i] ?? { reps: null, loadKg: null };
    const isReached =
      typeof target?.reps === 'number' &&
      (reps ?? 0) >= target.reps &&
      loadKg !== null &&
      loadKg > 0 &&
      loadKg >= (target.loadKg ?? 0);
    return isReached ? [loadKg + stepKg] : [];
  });
  return loads.length === sets.length ? loads : null;
}

// Only where no weight was typed yet. The reps stay to be filled in.
export const withLoads = (sets: WorkoutSet[], loads: number[]): WorkoutSet[] =>
  sets.map((set, i) =>
    set.completed || set.loadKg !== null
      ? set
      : { ...set, loadKg: loads[i] ?? null },
  );

// Whether no set of last time had as much weight and as many reps
export const isAhead = (set: WorkoutSet, previous: WorkoutItem | undefined) =>
  isFilled(set) &&
  !previous?.loadUnclear &&
  doneSets(previous).every(
    ({ reps, loadKg }) =>
      (reps ?? 0) < (set.reps ?? 0) || (loadKg ?? 0) < (set.loadKg ?? 0),
  );
