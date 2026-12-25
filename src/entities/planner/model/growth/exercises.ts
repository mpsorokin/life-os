// What is known about an exercise from the workouts, and the search for one
import { exercisesOf, nameKey, namesOf } from './catalogue.ts';
import { pastWorkouts } from './gym.ts';
import type { ExerciseDefinition, Planner } from '../types.ts';

// The finished workouts with it, newest first
export const exerciseLog = (planner: Planner, id: string) =>
  pastWorkouts(planner).flatMap((workout) =>
    workout.items
      .filter(({ exerciseId }) => exerciseId === id)
      .map((item) => ({ workout, item })),
  );

// How many workouts have it with weights that nobody has explained yet
export const unclearLoads = (planner: Planner, id: string) =>
  new Set(
    exerciseLog(planner, id)
      .filter(({ item }) => item.loadUnclear)
      .map(({ workout }) => workout.id),
  ).size;

// Its weights mean what they say: they count from now on.
export const settleLoads = (planner: Planner, id: string): Planner => ({
  ...planner,
  workouts: planner.workouts.map((workout) =>
    workout.items.some((i) => i.exerciseId === id && i.loadUnclear)
      ? {
          ...workout,
          items: workout.items.map(({ loadUnclear, ...item }) =>
            loadUnclear && item.exerciseId !== id
              ? { ...item, loadUnclear }
              : item,
          ),
        }
      : workout,
  ),
});

export interface FoundExercise {
  exercise: ExerciseDefinition;
  last: string | null; // the day of the last finished workout with it
  isExact: boolean; // the whole name or alias is what was asked for
}

// Exactly this name, one that begins so, one that has every word of it. Null: none
function matchOf(exercise: ExerciseDefinition, query: string): number | null {
  const names = namesOf(exercise).map(nameKey);
  const words = query.split(' ');
  if (names.includes(query)) return 0;
  if (names.some((name) => name.startsWith(query))) return 1;
  return names.some((name) => words.every((word) => name.includes(word)))
    ? 2
    : null;
}

// The best match first, then what was done lately, then the rest by the alphabet.
// Archived ones are here too: who shows them decides.
export function findExercises(
  planner: Planner,
  query: string,
): FoundExercise[] {
  const last = new Map<string, string>();
  for (const { date, items } of pastWorkouts(planner))
    for (const { exerciseId } of items)
      if (!last.has(exerciseId)) last.set(exerciseId, date);
  const asked = nameKey(query);
  return exercisesOf(planner)
    .flatMap((exercise) => {
      const match = matchOf(exercise, asked);
      return match === null
        ? []
        : [{ exercise, match, last: last.get(exercise.id) ?? null }];
    })
    .sort(
      (a, b) => a.match - b.match || (b.last ?? '').localeCompare(a.last ?? ''),
    )
    .map(({ match, ...found }) => ({
      ...found,
      isExact: asked !== '' && match === 0,
    }));
}
