// Workouts and weight
import { addDays, isSame, upsert, weekOf } from '@/shared/lib/index.ts';
import { findExercise, withExercises } from './catalogue.ts';
import { bestSet, isProved, openResults } from './results.ts';
import { clockFrom, tidyGroups, tidySession, withoutClock } from './session.ts';
import { doneItems, newItem } from './sets.ts';
import { findSkill, setStep } from './skills.ts';
import { findTask } from '../tasks/repeats.ts';
import type { Planner, Task, Workout, WorkoutItem } from '../types.ts';
import { setMark, toggleTask } from '../planner.ts';

const GYM_HABIT = 'gym';

const lower = (name: string) => name.trim().toLowerCase();

export const goalFor = (planner: Planner, exerciseId: string) =>
  openResults(planner, exerciseId)[0]?.reps;

export const workoutsInWeek = (planner: Planner, day: string) =>
  weekOf(day).filter((d) =>
    planner.workouts.some((w) => w.done && w.date === d),
  ).length;

// The later day first. Of one day, the workout that was added later.
const newestFirst = (workouts: Workout[]) =>
  [...workouts].reverse().sort((a, b) => b.date.localeCompare(a.date));

export const pastWorkouts = (planner: Planner) =>
  newestFirst(planner.workouts.filter((w) => w.done));

// Started and not finished. Usually there is one at most, older plans may have more.
export const draftsOf = (planner: Planner) =>
  newestFirst(planner.workouts.filter((w) => !w.done));

// The workout to go on with: an unfinished one, else the last one of today
export const currentWorkout = (planner: Planner, today: string) =>
  draftsOf(planner)[0] ?? pastWorkouts(planner).find((w) => w.date === today);

export const workoutTitle = ({ name }: Workout) => name.trim() || 'Workout';

/* The journal */

export interface JournalFilter {
  name: string; // a part of it
  exercise: string; // an id of the catalogue, '' is any
  from: string | null; // the first day
}

// The name of today. That of the workout is for one that is not in the catalogue.
export const exerciseName = (
  planner: Planner,
  { exerciseId, exercise }: Pick<WorkoutItem, 'exerciseId' | 'exercise'>,
) => findExercise(planner, exerciseId)?.name ?? exercise;

export interface NamedExercise {
  id: string;
  name: string;
}

// Every exercise of the finished workouts once, by the alphabet
export function pastExercises(planner: Planner): NamedExercise[] {
  const names = new Map<string, string>();
  for (const item of pastWorkouts(planner).flatMap((w) => w.items))
    if (!names.has(item.exerciseId))
      names.set(item.exerciseId, exerciseName(planner, item));
  return [...names]
    .map(([id, name]) => ({ id, name }))
    .sort((a, b) => a.name.localeCompare(b.name));
}

export const journalOf = (planner: Planner, filter: JournalFilter) =>
  pastWorkouts(planner).filter(
    (w) =>
      lower(workoutTitle(w)).includes(lower(filter.name)) &&
      (!filter.exercise ||
        w.items.some((i) => i.exerciseId === filter.exercise)) &&
      (filter.from === null || w.date >= filter.from),
  );

// The same exercise in the last workout before the given one. A workout has no hour,
// so of one day the earlier one is that which was added earlier.
export function previousOf(
  planner: Planner,
  workout: Workout,
  exerciseId: string,
) {
  const at = planner.workouts.findIndex(({ id }) => id === workout.id);
  const isBefore = ({ date }: Workout, i: number) =>
    date === workout.date ? at < 0 || i < at : date < workout.date;
  return newestFirst(
    planner.workouts.filter(
      (w, i) => w.done && w.id !== workout.id && isBefore(w, i),
    ),
  )
    .flatMap((w) => w.items)
    .find((item) => item.exerciseId === exerciseId);
}

// A new workout copies the last one's exercises with empty sets, under their names of
// today and without the archived ones.
export const newWorkout = (
  planner: Planner,
  id: string,
  date: string,
): Workout => ({
  id,
  date,
  name: 'Workout',
  done: false,
  items: (pastWorkouts(planner)[0]?.items ?? [])
    .filter(({ exerciseId }) => !findExercise(planner, exerciseId)?.archived)
    .map((item, i) =>
      newItem(`${id}-${i}`, {
        id: item.exerciseId,
        name: exerciseName(planner, item),
      }),
    ),
});

// An exercise that was named in the workout for the first time goes into the
// catalogue together with it.
export const saveWorkout = (planner: Planner, workout: Workout): Planner =>
  withExercises({ ...planner, workouts: upsert(planner.workouts, workout) });

// One unfinished workout at a time: another one is not started beside it. With the
// moment of the start it has a clock, without it a past one is written down.
export const beginWorkout = (
  planner: Planner,
  workout: Workout,
  startedAt?: number,
): Planner =>
  draftsOf(planner).length > 0
    ? planner
    : saveWorkout(planner, {
        ...workout,
        ...(startedAt !== undefined && { clock: clockFrom(startedAt) }),
      });

export const startWorkout = (
  planner: Planner,
  id: string,
  today: string,
  startedAt?: number,
): Planner => beginWorkout(planner, newWorkout(planner, id, today), startedAt);

// Changes what is stored now, not what the page showed. A workout that has been
// finished or deleted meanwhile stays as it is.
export const changeDraft = (
  planner: Planner,
  id: string,
  change: (workout: Workout) => Workout,
): Planner =>
  withExercises({
    ...planner,
    workouts: planner.workouts.map((w) =>
      w.id === id && !w.done ? tidySession(change(w)) : w,
    ),
  });

// Corrects a finished workout. It was finished once, so the habit, the steps and
// the tasks stay as they are. `before` is what the correction was made from: if
// something else is stored by now, nothing changes. Without a set that was done it
// would be no workout.
export function correctWorkout(
  planner: Planner,
  before: Workout | undefined,
  workout: Workout,
): Planner {
  const stored = planner.workouts.find(({ id }) => id === workout.id);
  const items = tidyGroups(doneItems(workout));
  if (!isSame(stored, before) || items.length === 0) return planner;
  return saveWorkout(planner, {
    ...workout,
    name: workoutTitle(workout),
    items,
  });
}

/* The task a workout was planned as */

// Steps that the task closes and that are still open
function openSteps(planner: Planner, { step, goal }: Task): number {
  const ofSkill =
    step &&
    findSkill(planner, step.skill)?.steps.find(({ id }) => id === step.step);
  const ofGoal =
    goal &&
    planner.goals
      .find(({ id }) => id === goal.goal)
      ?.steps.find(({ id }) => id === goal.step);
  return [ofSkill, ofGoal].filter((found) => found && !found.done).length;
}

// Closes the task of the workout and no other one. A skill step waits for the result,
// a goal step is closed as the task itself does it. The task remembers the workout
// only if all of it was closed here: otherwise there was another reason too.
function closeTask(before: Planner, next: Planner, workout: Workout): Planner {
  const { id, taskId } = workout;
  const was = taskId === undefined ? undefined : findTask(before, taskId);
  if (!was || was.done) return next;
  const { step, goal } = was;
  if (step && openSteps(next, { ...was, goal: undefined }) > 0) return next;
  const closed = findTask(next, was.id)?.done ? next : toggleTask(next, was.id);
  const links = Number(Boolean(step)) + Number(Boolean(goal));
  return openSteps(before, was) < links
    ? closed
    : {
        ...closed,
        tasks: closed.tasks.map((task) =>
          task.id === was.id ? { ...task, doneBy: id } : task,
        ),
      };
}

// The task that has no reason to be done without this workout
export function taskOpenedWithout(
  planner: Planner,
  id: string,
): Task | undefined {
  const workout = planner.workouts.find((w) => w.id === id);
  const task = workout?.taskId ? findTask(planner, workout.taskId) : undefined;
  if (!task?.done || task.doneBy !== id) return undefined;
  const left = {
    ...planner,
    workouts: planner.workouts.filter((w) => w !== workout),
  };
  const { step } = task;
  return left.workouts.some((w) => w.done && w.taskId === task.id) ||
    (step && isProved(left, step.skill, step.step))
    ? undefined
    : task;
}

// Without its result the task goes back to the plan, unless there is another reason
// for it to be done.
export function removeWorkout(planner: Planner, id: string): Planner {
  const task = taskOpenedWithout(planner, id);
  const next = {
    ...planner,
    workouts: planner.workouts.filter((w) => w.id !== id),
  };
  return task ? toggleTask(next, task.id) : next;
}

// Takes away the link to a task, one that was deleted for example.
export const unlinkTask = (planner: Planner, id: string): Planner => ({
  ...planner,
  workouts: planner.workouts.map((workout) => {
    if (workout.id !== id || workout.taskId === undefined) return workout;
    const kept = { ...workout };
    delete kept.taskId;
    return kept;
  }),
});

// Finishing a workout marks the gym habit, closes skill steps and the task it was
// planned as. Other tasks of the day stay open. Sets that are not marked as done are
// left out, and with none that is nothing is finished.
// The length is that of the workout: whoever finishes it has asked about the clock.
export function finishWorkout(planner: Planner, workout: Workout): Planner {
  if (planner.workouts.some((w) => w.id === workout.id && w.done))
    return planner;
  const items = tidyGroups(doneItems(workout));
  if (items.length === 0) return planner;
  const name = workoutTitle(workout);
  let next = saveWorkout(planner, {
    ...withoutClock(workout),
    name,
    items,
    done: true,
  });

  const habit = next.habits.find((h) => lower(h.name) === GYM_HABIT);
  if (habit) next = setMark(next, habit, workout.date, habit.target);

  for (const item of items)
    for (const { skill, step, reps } of openResults(next, item.exerciseId))
      if (bestSet(item) >= reps) next = setStep(next, skill, step, true);

  return closeTask(planner, next, workout);
}

export function setWeight(
  planner: Planner,
  day: string,
  kg: number | null,
): Planner {
  const weights = { ...planner.weights };
  if (kg === null) delete weights[day];
  else weights[day] = kg;
  return { ...planner, weights };
}

// Average over the 7 days up to and including the given one
export function weightAverage(planner: Planner, day: string): number | null {
  const values = Array.from(
    { length: 7 },
    (_, i) => planner.weights[addDays(day, -i)],
  ).filter((kg) => kg !== undefined);
  return values.length > 0
    ? values.reduce((sum, kg) => sum + kg, 0) / values.length
    : null;
}
