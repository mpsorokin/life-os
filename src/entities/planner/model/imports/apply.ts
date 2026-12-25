// Adding what was chosen, and taking an import back. The workouts were done long ago,
// so nothing is finished anew: habits, tasks, skill steps and saved reviews stay.
import { counted, isSame, uid } from '@/shared/lib/index.ts';
import {
  canRemove,
  findExercise,
  nameKey,
  removeExercise,
  withExercises,
} from '../growth/catalogue.ts';
import type { GymImport, Planner, Workout, WorkoutItem } from '../types.ts';
import { NEW_EXERCISE, type GymChoices, type GymPreview } from './compare.ts';
import { contentKey, type FoundWorkout } from './read.ts';

const NAME = 'Workout';

// “177 workouts, 27 weights”
export const importLabel = (workouts: number, weights: number) =>
  [
    workouts > 0 && counted(workouts, 'workout'),
    weights > 0 && counted(weights, 'weight'),
  ]
    .filter(Boolean)
    .join(', ');

function newIds(planner: Planner, { exercises }: GymPreview) {
  // The same id as for a name of an older workout (catalogue.ts), if it is free
  const idFor = (key: string) =>
    findExercise(planner, `own:${key}`) ? uid() : `own:${key}`;
  return new Map(exercises.map(({ key }) => [key, idFor(key)]));
}

// Everything at once. The same plan comes back if there is nothing to add. An exercise
// that is not chosen yet is a mistake of the page.
export function importGym(
  planner: Planner,
  preview: GymPreview,
  choices: GymChoices,
  { id: batch, at }: Pick<GymImport, 'id' | 'at'>,
): Planner {
  const created = newIds(planner, preview);
  const itemFrom = (
    { name, sets }: FoundWorkout['items'][number],
    id: string,
  ): WorkoutItem => {
    const key = nameKey(name);
    const choice = choices.exercises[key];
    const exerciseId =
      choice?.to === NEW_EXERCISE ? created.get(key) : choice?.to;
    if (!choice || !exerciseId) throw new Error(`${name} is not chosen`);
    const isUnclear =
      !choice.isClear && sets.some(({ loadKg }) => loadKg !== null);
    return {
      id,
      exerciseId,
      exercise: name,
      sets: sets.map((set, i) => ({
        id: `${id}-${i}`,
        ...set,
        completed: true,
      })),
      ...(isUnclear && { loadUnclear: true }),
    };
  };
  const workouts = preview.workouts
    .filter(({ key }) => choices.add[key] !== false)
    .map(({ key, date, items }): Workout => {
      const id = uid();
      return {
        id,
        date,
        name: NAME,
        done: true,
        items: items.map((item, i) => itemFrom(item, `${id}-${i}`)),
        source: { key, batch },
      };
    });
  const weights = [
    ...preview.weights,
    ...Object.entries(choices.weights).flatMap(([date, kg]) =>
      kg === null ? [] : [{ date, kg }],
    ),
  ];
  if (workouts.length + weights.length === 0) return planner;

  const next = withExercises({
    ...planner,
    workouts: [...planner.workouts, ...workouts],
  });
  const old = new Set(planner.exercises.map(({ id }) => id));
  return {
    ...next,
    weights: {
      ...planner.weights,
      ...Object.fromEntries(weights.map(({ date, kg }) => [date, kg])),
    },
    imports: [
      ...planner.imports,
      {
        id: batch,
        at,
        workouts: workouts.map(({ id }) => id),
        weights: Object.fromEntries(
          weights.map(({ date, kg }) => [
            date,
            { was: planner.weights[date] ?? null, now: kg },
          ]),
        ),
        exercises: next.exercises.flatMap(({ id }) =>
          old.has(id) ? [] : [id],
        ),
      },
    ],
  };
}

/* Taking it back */

export interface TakeBack {
  workouts: Workout[]; // as they were imported, but for what their weights mean
  weights: string[]; // days
  changedWorkouts: Workout[]; // corrected since, so the user decides
  changedWeights: { date: string; was: number | null; kg: number }[];
}

const isAsImported = (workout: Workout) =>
  workout.name === NAME &&
  workout.minutes === undefined &&
  contentKey(workout) === workout.source?.key;

// What of an import is still there. What was deleted since is not to be found.
export function leftOf(planner: Planner, batch: GymImport): TakeBack {
  const ids = new Set(batch.workouts);
  const there = planner.workouts.filter(({ id }) => ids.has(id));
  const weights = Object.entries(batch.weights).flatMap(
    ([date, { was, now }]) => {
      const kg = planner.weights[date];
      return kg === undefined ? [] : [{ date, was, kg, isSame: kg === now }];
    },
  );
  return {
    workouts: there.filter(isAsImported),
    weights: weights.flatMap((w) => (w.isSame ? [w.date] : [])),
    changedWorkouts: there.filter((workout) => !isAsImported(workout)),
    changedWeights: weights.flatMap(({ isSame: same, ...weight }) =>
      same ? [] : [weight],
    ),
  };
}

// `also`: ids and days of what was changed since and has to go too. What stays is known
// by its source, so the same file does not bring it again.
export function takeBackImport(
  planner: Planner,
  id: string,
  also: string[] = [],
): Planner {
  const batch = planner.imports.find((other) => other.id === id);
  if (!batch) return planner;
  const left = leftOf(planner, batch);
  const gone = new Set([...left.workouts.map((w) => w.id), ...also]);
  const weights = { ...planner.weights };
  for (const date of [
    ...left.weights,
    ...left.changedWeights.flatMap((w) => (gone.has(w.date) ? [w.date] : [])),
  ]) {
    const was = batch.weights[date]?.was ?? null;
    if (was === null) delete weights[date];
    else weights[date] = was;
  }
  const next: Planner = {
    ...planner,
    workouts: planner.workouts.filter((workout) => !gone.has(workout.id)),
    weights,
    imports: planner.imports.filter((other) => other !== batch),
  };
  // An exercise that came with it goes too, unless it is used or was changed.
  return batch.exercises.reduce((plan, own) => {
    const exercise = findExercise(plan, own);
    const isPlain =
      exercise &&
      isSame(
        [exercise.aliases, exercise.muscle, exercise.archived],
        [[], null, undefined],
      ) &&
      exercise.equipment === undefined;
    return isPlain && canRemove(plan, own) ? removeExercise(plan, own) : plan;
  }, next);
}
