// Templates of workouts: what to do and what to aim at. A workout takes a copy, so a
// change of the template touches nothing that was started from it. Templates of days
// and weeks are another thing (templates/templates.ts).
import { upsert } from '@/shared/lib/index.ts';
import { withExercises } from './catalogue.ts';
import { beginWorkout, exerciseName, workoutTitle } from './gym.ts';
import { groupOf, tidyGroups } from './session.ts';
import { doneItems, emptySet } from './sets.ts';
import type {
  Planner,
  SetTarget,
  Workout,
  WorkoutCategory,
  WorkoutItem,
  WorkoutTemplate,
  WorkoutTemplateItem,
} from '../types.ts';

type NewId = () => string;

export const WORKOUT_CATEGORIES: Record<WorkoutCategory, string> = {
  push: 'Push',
  pull: 'Pull',
  legs: 'Legs',
  upper: 'Upper body',
  lower: 'Lower body',
  full: 'Full body',
};
export const WORKOUT_CATEGORY_IDS = Object.keys(
  WORKOUT_CATEGORIES,
) as WorkoutCategory[];

export const hasTarget = ({ reps, loadKg }: SetTarget) =>
  reps !== null || loadKg !== null;

/* The library */

export const findWorkoutTemplate = (planner: Planner, id: string) =>
  planner.workoutTemplates.find((template) => template.id === id);

// A name and something to do
export const isTemplateReady = ({
  name,
  items,
}: Pick<WorkoutTemplate, 'name' | 'items'>) =>
  name.trim() !== '' && items.some(({ sets }) => sets.length > 0);

// An exercise named here for the first time goes into the catalogue.
export const saveWorkoutTemplate = (
  planner: Planner,
  template: WorkoutTemplate,
): Planner =>
  isTemplateReady(template)
    ? withExercises({
        ...planner,
        workoutTemplates: upsert(planner.workoutTemplates, {
          ...template,
          name: template.name.trim(),
          items: tidyGroups(template.items),
        }),
      })
    : planner;

export const removeWorkoutTemplate = (
  planner: Planner,
  id: string,
): Planner => ({
  ...planner,
  workoutTemplates: planner.workoutTemplates.filter((t) => t.id !== id),
});

export const archiveWorkoutTemplate = (
  planner: Planner,
  id: string,
  archived: boolean,
): Planner => ({
  ...planner,
  workoutTemplates: planner.workoutTemplates.map((template) =>
    template.id === id
      ? { ...template, archived: archived || undefined }
      : template,
  ),
});

// Copies exercises with ids of their own, and what was a superset is one again.
function ownItem(newId: NewId) {
  const groups = new Map<string, string>();
  return (item: WorkoutTemplateItem): WorkoutTemplateItem => {
    const { groupId, exerciseId, exercise, sets } = item;
    if (groupId !== undefined && !groups.has(groupId))
      groups.set(groupId, newId());
    return {
      id: newId(),
      exerciseId,
      exercise,
      sets: sets.map(({ reps, loadKg }) => ({ id: newId(), reps, loadKg })),
      ...(groupId !== undefined && { groupId: groups.get(groupId) }),
    };
  };
}

export function copyWorkoutTemplate(
  planner: Planner,
  id: string,
  newId: NewId,
): Planner {
  const known = findWorkoutTemplate(planner, id);
  if (!known) return planner;
  return saveWorkoutTemplate(planner, {
    ...known,
    id: newId(),
    name: `${known.name} (copy)`,
    items: known.items.map(ownItem(newId)),
    archived: undefined,
  });
}

// The day of the last workout started from each template, by its id
export function templateDays({ workouts }: Planner): Map<string, string> {
  const days = new Map<string, string>();
  for (const { template, date } of workouts)
    if (template && date > (days.get(template.id) ?? ''))
      days.set(template.id, date);
  return days;
}

/* Exercises and sets of a template */

export const templateItem = (
  { id: exerciseId, name: exercise }: { id: string; name: string },
  id: string,
  newId: NewId,
): WorkoutTemplateItem => ({
  id,
  exerciseId,
  exercise,
  sets: Array.from({ length: 3 }, () => ({
    id: newId(),
    reps: null,
    loadKg: null,
  })),
});

// One more set like the last one
export const addTemplateSet = (
  item: WorkoutTemplateItem,
  id: string,
): WorkoutTemplateItem => ({
  ...item,
  sets: [...item.sets, { reps: null, loadKg: null, ...item.sets.at(-1), id }],
});

// The reps stay, the weights belong to the exercise that was there.
export const replaceExercise = (
  item: WorkoutTemplateItem,
  { id, name }: { id: string; name: string },
): WorkoutTemplateItem => ({
  ...item,
  exerciseId: id,
  exercise: name,
  sets: item.sets.map((set) => ({ ...set, loadKg: null })),
});

export const withoutTargets = (
  items: WorkoutTemplateItem[],
): WorkoutTemplateItem[] =>
  items.map((item) => ({
    ...item,
    sets: item.sets.map(({ id }) => ({ id, reps: null, loadKg: null })),
  }));

// A superset stands together, so it is one block.
const blocksOf = (items: WorkoutTemplateItem[]) =>
  items.flatMap((item) => {
    const group = groupOf(items, item);
    return group[0] === item ? [group] : [];
  });

// The copy stands after its block and is in no superset.
export const copyTemplateItem = (
  items: WorkoutTemplateItem[],
  id: string,
  copyId: string,
  newId: NewId,
): WorkoutTemplateItem[] =>
  blocksOf(items).flatMap((block) => {
    const item = block.find((one) => one.id === id);
    if (!item) return block;
    const sets = item.sets.map((set) => ({ ...set, id: newId() }));
    return [...block, { ...item, id: copyId, sets, groupId: undefined }];
  });

// One place up or down: within its superset first, then the whole superset past what
// stands next to it. The same list if there is nowhere to go.
export function moveTemplateItem(
  items: WorkoutTemplateItem[],
  id: string,
  step: 1 | -1,
): WorkoutTemplateItem[] {
  const blocks = blocksOf(items);
  const at = blocks.findIndex((block) => block.some((item) => item.id === id));
  const block = blocks[at];
  if (!block) return items;
  const inside = block.findIndex((item) => item.id === id);
  if (block[inside + step]) {
    const turned = swapped(block, inside, inside + step);
    return blocks.flatMap((one) => (one === block ? turned : one));
  }
  return blocks[at + step] ? swapped(blocks, at, at + step).flat() : items;
}

function swapped<T>(list: T[], a: number, b: number): T[] {
  const next = [...list];
  [next[a], next[b]] = [next[b] as T, next[a] as T];
  return next;
}

/* From a workout and back into one */

// Every set that was done, with its own numbers. A weight that nobody has explained yet
// is nothing to aim at.
const itemsOfWorkout = (
  workout: Workout,
  newId: NewId,
): WorkoutTemplateItem[] =>
  tidyGroups(
    doneItems(workout)
      .map(({ loadUnclear, sets, ...item }) => ({
        ...item,
        sets: sets.map(({ id, reps, loadKg }) => ({
          id,
          reps,
          loadKg: loadUnclear ? null : loadKg,
        })),
      }))
      .map(ownItem(newId)),
  );

export const templateOfWorkout = (workout: Workout, newId: NewId) => ({
  name: workoutTitle(workout),
  items: itemsOfWorkout(workout, newId),
});

// An exercise to do: nothing is filled in, and its name is that of today.
const emptyItem =
  (planner: Planner) =>
  ({ sets, ...item }: WorkoutTemplateItem): WorkoutItem => ({
    ...item,
    exercise: exerciseName(planner, item),
    sets: sets.map(({ id, ...target }) => ({
      ...emptySet(id),
      ...(hasTarget(target) && { target }),
    })),
  });

// A new workout by the template. The catalogue is only asked for names.
export const instantiateWorkout = (
  template: WorkoutTemplate,
  id: string,
  day: string,
  planner: Planner,
  newId: NewId,
): Workout => ({
  id,
  date: day,
  name: template.name,
  done: false,
  items: tidyGroups(template.items.map(ownItem(newId)).map(emptyItem(planner))),
  template: { id: template.id, name: template.name },
});

export function startFromTemplate(
  planner: Planner,
  templateId: string,
  id: string,
  day: string,
  startedAt: number,
  newId: NewId,
): Planner {
  const template = findWorkoutTemplate(planner, templateId);
  return template
    ? beginWorkout(
        planner,
        instantiateWorkout(template, id, day, planner, newId),
        startedAt,
      )
    : planner;
}

// The same exercises, as many sets and the same supersets. No numbers: last time shows
// them anyway.
export function repeatWorkout(
  planner: Planner,
  workoutId: string,
  id: string,
  day: string,
  startedAt: number,
  newId: NewId,
): Planner {
  const workout = planner.workouts.find((w) => w.id === workoutId);
  if (!workout) return planner;
  return beginWorkout(
    planner,
    {
      id,
      date: day,
      name: workoutTitle(workout),
      done: false,
      items: withoutTargets(itemsOfWorkout(workout, newId)).map(
        emptyItem(planner),
      ),
    },
    startedAt,
  );
}
