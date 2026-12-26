// What the files would add to the plan and what has to be decided first. Nothing here
// changes the plan.
import { exercisesNamed, findExercise, nameKey } from '../growth/catalogue.ts';
import { countGoal } from '../growth/progress.ts';
import { doneItems } from '../growth/sets.ts';
import type { ExerciseDefinition, Goal, Planner, Workout } from '../types.ts';
import { contentKey, type FoundWorkout, type GymFile } from './read.ts';

export interface SameDay {
  workout: FoundWorkout;
  there: Workout[]; // workouts of the plan on that day
}
export interface WeightChoice {
  date: string;
  now: number | null; // null: the plan has none
  offers: number[]; // more than one if the files differ
}
export interface ExerciseRow {
  key: string; // the name without its case and spaces
  name: string;
  found: ExerciseDefinition[]; // those with this name: none, one or several
  workouts: number;
  sets: number;
  loads: [least: number, most: number] | null; // null: no weights
}
export interface GymPreview {
  from: string | null; // the days of the files
  to: string | null;
  workouts: FoundWorkout[]; // new ones, those of `sameDay` too
  knownWorkouts: number; // in the plan already, or in the files twice
  sameDay: SameDay[];
  weights: { date: string; kg: number }[]; // new, with nothing to decide
  knownWeights: number;
  weightChoices: WeightChoice[];
  exercises: ExerciseRow[]; // of the new workouts
}

// Files are taken by their names, so the order they were chosen in changes nothing.
// `numeric`: pt2 before pt10.
const inOrder = (files: GymFile[]) =>
  files
    .filter(({ errors }) => errors.length === 0)
    .sort((a, b) => a.name.localeCompare(b.name, undefined, { numeric: true }));

function weightsOf(planner: Planner, files: GymFile[]) {
  const offers = new Map<string, Set<number>>();
  let total = 0;
  for (const { date, kg } of files.flatMap((file) => file.weights)) {
    offers.set(date, (offers.get(date) ?? new Set()).add(kg));
    total++;
  }
  const weights: GymPreview['weights'] = [];
  const weightChoices: WeightChoice[] = [];
  for (const [date, values] of [...offers].sort(([a], [b]) =>
    a.localeCompare(b),
  )) {
    const now = planner.weights[date] ?? null;
    const others = [...values].filter((kg) => kg !== now).sort((a, b) => a - b);
    const [kg] = others;
    if (kg === undefined) continue;
    if (now === null && others.length === 1) weights.push({ date, kg });
    else weightChoices.push({ date, now, offers: others });
  }
  const open = weightChoices.reduce((sum, c) => sum + c.offers.length, 0);
  const knownWeights = total - weights.length - open;
  return { weights, weightChoices, knownWeights };
}

function exerciseRows(planner: Planner, workouts: FoundWorkout[]) {
  const rows = new Map<string, ExerciseRow>();
  for (const { items } of workouts) {
    const seen = new Set<string>();
    for (const { name, sets } of items) {
      const key = nameKey(name);
      const row = rows.get(key) ?? {
        ...{ key, name, found: exercisesNamed(planner, name) },
        ...{ workouts: 0, sets: 0, loads: null },
      };
      rows.set(key, row);
      if (!seen.has(key)) row.workouts++;
      seen.add(key);
      row.sets += sets.length;
      for (const { loadKg } of sets)
        if (loadKg !== null)
          row.loads = [
            Math.min(row.loads?.[0] ?? loadKg, loadKg),
            Math.max(row.loads?.[1] ?? loadKg, loadKg),
          ];
    }
  }
  return [...rows.values()].sort((a, b) => a.name.localeCompare(b.name));
}

export function compareGym(planner: Planner, all: GymFile[]): GymPreview {
  const files = inOrder(all);
  // A corrected workout is known by where it came from, one written by hand by what
  // is in it.
  const known = new Set(
    planner.workouts.flatMap((workout) => [
      ...(workout.source ? [workout.source.key] : []),
      ...(workout.done
        ? [contentKey({ ...workout, items: doneItems(workout) })]
        : []),
    ]),
  );
  const found = files.flatMap((file) => file.workouts);
  const fresh = new Map<string, FoundWorkout>();
  for (const workout of found)
    if (!known.has(workout.key) && !fresh.has(workout.key))
      fresh.set(workout.key, workout);
  const workouts = [...fresh.values()].sort((a, b) =>
    a.date.localeCompare(b.date),
  );
  const days = [
    ...found.map(({ date }) => date),
    ...files.flatMap((file) => file.weights.map(({ date }) => date)),
  ].sort();
  return {
    from: days[0] ?? null,
    to: days.at(-1) ?? null,
    workouts,
    knownWorkouts: found.length - workouts.length,
    sameDay: workouts.flatMap((workout) => {
      const there = planner.workouts.filter((w) => w.date === workout.date);
      const isAlone = workouts.every(
        (other) => other === workout || other.date !== workout.date,
      );
      return there.length === 0 && isAlone ? [] : [{ workout, there }];
    }),
    ...weightsOf(planner, files),
    exercises: exerciseRows(planner, workouts),
  };
}

/* The choices */

export const NEW_EXERCISE = '';

export interface ExerciseChoice {
  to: string | null; // an id, NEW_EXERCISE, or null: not chosen yet
  isClear: boolean; // the weights mean what the planner takes them for
}
export interface GymChoices {
  add: Record<string, boolean>; // workouts of one day, by their keys
  weights: Record<string, number | null>; // by the day, null: leave it as it is
  exercises: Record<string, ExerciseChoice>; // by the key of the name
}

// What may be wrong about a weight. The planner takes one without the weight of the
// body and without a second dumbbell (WorkoutSet).
export type LoadDoubt = 'body' | 'pair' | 'unknown';
const DOUBTS: Record<string, LoadDoubt> = {
  'pull-ups': 'body',
  dips: 'body',
  'push-ups': 'body',
  'dumbbell-shoulder-press': 'pair',
  'incline-dumbbell-curls': 'pair',
  'walking-lunges': 'pair',
  shrugs: 'pair',
  'incline-dumbbell-press': 'pair',
  'lateral-raises': 'pair',
  'hammer-curls': 'pair',
};
export const loadDoubt = (
  planner: Planner,
  id: string | null,
): LoadDoubt | null =>
  id && findExercise(planner, id) ? (DOUBTS[id] ?? null) : 'unknown';

// What is chosen until the user says something else. A workout is not added beside one
// of the plan by itself, and no weight is replaced.
export function gymChoices(
  planner: Planner,
  preview: GymPreview,
  made: GymChoices,
): GymChoices {
  return {
    add: Object.fromEntries(
      preview.sameDay.map(({ workout: { key }, there }) => [
        key,
        made.add[key] ?? there.length === 0,
      ]),
    ),
    weights: Object.fromEntries(
      preview.weightChoices.map(({ date, offers }) => {
        const kg = made.weights[date] ?? null;
        return [date, kg !== null && offers.includes(kg) ? kg : null];
      }),
    ),
    exercises: Object.fromEntries(
      preview.exercises.map(({ key, found }) => {
        const [first, second] = found;
        const to = second ? null : (first?.id ?? NEW_EXERCISE);
        const isClear = loadDoubt(planner, to) === null;
        return [key, made.exercises[key] ?? { to, isClear }];
      }),
    ),
  };
}

/* What the plan counts by the workouts and the weight */

export interface MovedGoal {
  goal: Goal;
  was: number;
  now: number;
  total: number;
}

export const movedGoals = (before: Planner, after: Planner): MovedGoal[] =>
  before.goals
    .filter(({ completed }) => !completed)
    .flatMap((goal) => {
      const { done: was } = countGoal(before, goal);
      const { done: now, total } = countGoal(after, goal);
      return was === now ? [] : [{ goal, was, now, total }];
    });
