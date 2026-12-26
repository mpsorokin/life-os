// The catalogue of exercises: the ones that come with the app and the user's own. A
// workout keeps the id of an exercise and the name it had then, so a new name
// changes the catalogue and not the past.
import { isRecord, upsert } from '@/shared/lib/index.ts';
import type {
  ExerciseDefinition,
  Muscle,
  Planner,
  WorkoutItem,
  WorkoutTemplateItem,
} from '../types.ts';

export const MUSCLES: Record<Muscle, string> = {
  chest: 'Chest',
  back: 'Back',
  shoulders: 'Shoulders',
  biceps: 'Biceps',
  triceps: 'Triceps',
  legs: 'Legs',
  core: 'Core',
  cardio: 'Cardio',
  full: 'Full body',
};
export const MUSCLE_IDS = Object.keys(MUSCLES) as Muscle[];

const builtIn = (
  id: string,
  name: string,
  muscle: Muscle,
  aliases: string[] = [],
): ExerciseDefinition => ({ id, name, aliases, muscle, measure: 'reps' });

// Workouts on devices keep these ids, so an id never changes or gets another meaning.
// An alias is only another spelling of the same exercise. What the user changes here
// is stored in the plan under the same id (Planner.exercises).
const BUILT_IN: ExerciseDefinition[] = [
  builtIn('pull-ups', 'Pull-ups', 'back', ['Pullups', 'Pull ups']),
  builtIn('dips', 'Dips', 'triceps'),
  builtIn('push-ups', 'Push-ups', 'chest', ['Pushups', 'Push ups']),
  builtIn('squats', 'Squats', 'legs'),
  builtIn('bench-press', 'Bench press', 'chest'),
  builtIn('dumbbell-shoulder-press', 'Dumbbell Shoulder Press', 'shoulders'),
  builtIn('seated-cable-row', 'Seated Cable Row', 'back'),
  builtIn('leg-press', 'Leg Press', 'legs'),
  builtIn('walking-lunges', 'Walking Lunges', 'legs'),
  builtIn('barbell-curl', 'Barbell Curl', 'biceps'),
  builtIn('incline-dumbbell-curls', 'Incline Dumbbell Curls', 'biceps'),
  builtIn('rope-triceps-pushdown', 'Rope Triceps Pushdown', 'triceps'),
  builtIn('shrugs', 'Shrugs', 'back'),
  builtIn('deadlift', 'Deadlift', 'back'),
  builtIn('barbell-row', 'Barbell Row', 'back'),
  builtIn('lat-pulldown', 'Lat Pulldown', 'back'),
  builtIn('incline-dumbbell-press', 'Incline Dumbbell Press', 'chest'),
  builtIn('overhead-press', 'Overhead Press', 'shoulders'),
  builtIn('lateral-raises', 'Lateral Raises', 'shoulders', ['Lateral Raise']),
  builtIn('face-pulls', 'Face Pulls', 'shoulders', ['Face Pull']),
  builtIn('hammer-curls', 'Hammer Curls', 'biceps', ['Hammer Curl']),
  builtIn('triceps-pushdown', 'Triceps Pushdown', 'triceps', [
    'Tricep Pushdowns',
  ]),
  builtIn('romanian-deadlift', 'Romanian Deadlift', 'legs'),
  builtIn('leg-curl', 'Leg Curl', 'legs', ['Leg Curls']),
  builtIn('leg-extension', 'Leg Extension', 'legs', ['Leg Extensions']),
  builtIn('calf-raises', 'Calf Raises', 'legs', ['Calf Raise']),
  builtIn('crunch-machine', 'Crunch Machine', 'core'),
];

export const isBuiltIn = (id: string) => BUILT_IN.some((e) => e.id === id);

/* Names */

export const tidyName = (name: string) => name.trim().replace(/\s+/g, ' ');

// Names that differ only in case and spaces are one name.
export const nameKey = (name: string) =>
  tidyName(name.normalize('NFC')).toLowerCase();

export const namesOf = ({ name, aliases }: ExerciseDefinition) => [
  name,
  ...aliases,
];

/* Looking up */

interface Catalogue {
  all: ExerciseDefinition[]; // by the alphabet
  byId: Map<string, ExerciseDefinition>;
  byName: Map<string, ExerciseDefinition[]>;
}

const made = new WeakMap<ExerciseDefinition[], Catalogue>();

// Made once for a list: the plan is asked about every exercise of every workout.
function catalogueOf(own: ExerciseDefinition[]): Catalogue {
  const known = made.get(own);
  if (known) return known;
  // The user may have made an exercise before the app got it. Then only theirs is there,
  // with its workouts.
  const ids = new Set(own.map(({ id }) => id));
  const names = new Set(
    own
      .filter(({ id }) => !isBuiltIn(id))
      .flatMap((e) => namesOf(e).map(nameKey)),
  );
  const free = BUILT_IN.filter(
    (e) =>
      ids.has(e.id) || !namesOf(e).some((name) => names.has(nameKey(name))),
  );
  const byId = new Map([...free, ...own].map((e) => [e.id, e]));
  const all = [...byId.values()].sort((a, b) => a.name.localeCompare(b.name));
  const byName = new Map<string, ExerciseDefinition[]>();
  for (const exercise of all)
    for (const key of new Set(namesOf(exercise).map(nameKey)))
      byName.set(key, [...(byName.get(key) ?? []), exercise]);
  const catalogue = { all, byId, byName };
  made.set(own, catalogue);
  return catalogue;
}

export const exercisesOf = (planner: Planner) =>
  catalogueOf(planner.exercises).all;

export const findExercise = (planner: Planner, id: string) =>
  catalogueOf(planner.exercises).byId.get(id);

// The built-in exercise, or the user's own one that stands in its place
export function counterpartOf(planner: Planner, id: string) {
  const exercise = BUILT_IN.find((e) => e.id === id);
  const names = exercise ? namesOf(exercise) : [];
  return (
    findExercise(planner, id) ??
    names.flatMap((name) => exercisesNamed(planner, name))[0]
  );
}

// All that have this name or alias. More than one only if two tabs or devices have
// named them apart from each other.
export const exercisesNamed = (planner: Planner, name: string) =>
  catalogueOf(planner.exercises).byName.get(nameKey(name)) ?? [];

/* Exercises of older workouts */

const ownDefinition = (id: string, name: string): ExerciseDefinition => ({
  id,
  name,
  aliases: [],
  muscle: null,
  measure: 'reps',
});

// The id for a name alone. An unknown name gets one that is made of it, the same
// however often the plan is read. Of two candidates none is chosen.
function idOfName({ byName }: Catalogue, name: string): string {
  const [first, second] = byName.get(nameKey(name)) ?? [];
  return first && !second ? first.id : `own:${nameKey(name)}`;
}

const NONE: ExerciseDefinition[] = [];
export const builtInId = (name: string) => idOfName(catalogueOf(NONE), name);

// Every exercise of a workout or of a template is in the catalogue after this. It gives
// ids to the
// items stored before 0.26, and takes the name out of a workout when an exercise is
// new or has left the app. The plan may be from a file that is not checked yet, so
// what is damaged stays as it is.
export function withExercises(planner: Planner): Planner {
  const catalogue = catalogueOf(planner.exercises);
  const added = new Map<string, ExerciseDefinition>();
  let hasNewIds = false;

  const identified = (item: WorkoutItem): WorkoutItem => {
    const raw: unknown = item;
    if (!isRecord(raw) || typeof raw.exercise !== 'string') return item;
    if (raw.exerciseId !== undefined && typeof raw.exerciseId !== 'string')
      return item;
    const id = raw.exerciseId ?? idOfName(catalogue, raw.exercise);
    if (id && !catalogue.byId.has(id) && !added.has(id))
      added.set(id, ownDefinition(id, tidyName(raw.exercise)));
    if (raw.exerciseId !== undefined) return item;
    hasNewIds = true;
    return { ...item, exerciseId: id };
  };
  const workouts = planner.workouts.map((workout) => {
    const raw: unknown = workout;
    if (!isRecord(raw) || !Array.isArray(raw.items)) return workout;
    const items = workout.items.map(identified);
    return items.every((item, i) => item === workout.items[i])
      ? workout
      : { ...workout, items };
  });

  // Templates came after the ids, so only the definition may be missing.
  const known = ({
    exerciseId: id,
    exercise,
  }: Partial<WorkoutTemplateItem>) => {
    if (typeof id !== 'string' || typeof exercise !== 'string') return;
    if (id && !catalogue.byId.has(id) && !added.has(id))
      added.set(id, ownDefinition(id, tidyName(exercise)));
  };
  for (const template of planner.workoutTemplates) {
    const raw: unknown = template;
    if (isRecord(raw) && Array.isArray(raw.items))
      raw.items.filter(isRecord).forEach(known);
  }

  if (!hasNewIds && added.size === 0) return planner;
  return {
    ...planner,
    workouts: hasNewIds ? workouts : planner.workouts,
    exercises:
      added.size > 0
        ? [...planner.exercises, ...added.values()]
        : planner.exercises,
  };
}

/* Changing */

// The first of the names that belongs to another exercise, and that exercise
export function takenName(planner: Planner, names: string[], id?: string) {
  for (const name of names) {
    const exercise = exercisesNamed(planner, name).find((e) => e.id !== id);
    if (exercise) return { name: tidyName(name), exercise };
  }
  return null;
}

// Adds an exercise or changes one. The name it had before stays as an alias, so it is
// still found by it. With a name of another exercise nothing changes.
export function saveExercise(
  planner: Planner,
  exercise: ExerciseDefinition,
): Planner {
  const { id } = exercise;
  const name = tidyName(exercise.name);
  if (!name || takenName(planner, namesOf(exercise), id)) return planner;
  const before = findExercise(planner, id)?.name;
  const old = before && !takenName(planner, [before], id) ? [before] : [];
  const aliases = new Map(
    [...exercise.aliases, ...old].map((alias) => [
      nameKey(alias),
      tidyName(alias),
    ]),
  );
  aliases.delete('');
  aliases.delete(nameKey(name));
  return {
    ...planner,
    exercises: upsert(planner.exercises, {
      ...exercise,
      name,
      aliases: [...aliases.values()],
    }),
  };
}

// An archived one is not offered any more. Its workouts and results stay.
export function archiveExercise(
  planner: Planner,
  id: string,
  archived: boolean,
): Planner {
  const exercise = findExercise(planner, id);
  return exercise
    ? {
        ...planner,
        exercises: upsert(planner.exercises, { ...exercise, archived }),
      }
    : planner;
}

// Only the user's own one that no workout and no template has: a mistake in typing, for
// example
export const canRemove = (planner: Planner, id: string) =>
  !isBuiltIn(id) &&
  ![...planner.workouts, ...planner.workoutTemplates].some(({ items }) =>
    items.some(({ exerciseId }) => exerciseId === id),
  );

export const removeExercise = (planner: Planner, id: string): Planner =>
  canRemove(planner, id)
    ? { ...planner, exercises: planner.exercises.filter((e) => e.id !== id) }
    : planner;
