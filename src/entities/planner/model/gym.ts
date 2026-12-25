// Workouts and weight
import { addDays, upsert, weekOf } from '@/shared/lib/index.ts';
import { findSkill, setStep } from './skills.ts';
import type { Exercise, Planner, Workout } from './types.ts';
import { saveTask, setMark, tasksOn } from './planner.ts';

// Results that close the steps of a skill, in the order of the steps. Names are
// compared in lower case; the Russian ones may still be typed in by hand.
const GOALS = [
  {
    skill: 'pullups',
    names: ['pull-ups', 'pullups', 'подтягивания'],
    reps: [5, 10],
  },
  { skill: 'dips', names: ['dips', 'брусья'], reps: [8, 15] },
  {
    skill: 'pushups',
    names: ['push-ups', 'pushups', 'отжимания'],
    reps: [20, 30],
  },
  { skill: 'squats', names: ['squats', 'приседания'], reps: [30, 50] },
];
const GYM_HABITS = ['gym', 'зал'];

const lower = (name: string) => name.trim().toLowerCase();

// Steps the exercise can still close, and the reps each of them takes
function openGoals(planner: Planner, exercise: string) {
  const goal = GOALS.find(({ names }) => names.includes(lower(exercise)));
  if (!goal) return [];
  const { skill } = goal;
  const open = findSkill(planner, skill)?.steps.filter((step) => !step.done);
  return goal.reps
    .map((reps, i) => ({ skill, step: `${skill}-${i}`, reps }))
    .filter(({ step }) => open?.some(({ id }) => id === step));
}

export const goalFor = (planner: Planner, exercise: string) =>
  openGoals(planner, exercise)[0]?.reps;

export const bestSet = (item: Exercise | undefined) =>
  Math.max(0, ...(item?.sets ?? []).map((reps) => reps ?? 0));

export const workoutsInWeek = (planner: Planner, day: string) =>
  weekOf(day).filter((d) =>
    planner.workouts.some((w) => w.done && w.date === d),
  ).length;

// Finished ones, newest first
export const pastWorkouts = (planner: Planner) =>
  planner.workouts
    .filter((w) => w.done)
    .sort((a, b) => b.date.localeCompare(a.date));

// The same exercise in the last workout before the given one
export const previousOf = (
  planner: Planner,
  workout: Workout,
  exercise: string,
) =>
  pastWorkouts(planner)
    .filter((w) => w.id !== workout.id && w.date <= workout.date)
    .flatMap((w) => w.items)
    .find((item) => item.exercise === exercise);

// A new workout copies the last one's exercises with empty reps.
export const newWorkout = (
  planner: Planner,
  id: string,
  date: string,
): Workout => ({
  id,
  date,
  name: 'Workout',
  done: false,
  items: (pastWorkouts(planner)[0]?.items ?? []).map(({ exercise }) => ({
    exercise,
    sets: [null, null, null],
  })),
});

export const saveWorkout = (planner: Planner, workout: Workout): Planner => ({
  ...planner,
  workouts: upsert(planner.workouts, workout),
});

export const removeWorkout = (planner: Planner, id: string): Planner => ({
  ...planner,
  workouts: planner.workouts.filter((w) => w.id !== id),
});

// Finishing a workout marks the gym habit and closes skill steps
// and the day's tasks. A task with a step is closed only by the result.
export function finishWorkout(planner: Planner, workout: Workout): Planner {
  const items = workout.items
    .map((item) => ({ ...item, sets: item.sets.filter((reps) => reps) }))
    .filter((item) => item.sets.length > 0);
  let next = saveWorkout(planner, { ...workout, items, done: true });

  const habit = next.habits.find((h) => GYM_HABITS.includes(lower(h.name)));
  if (habit) next = setMark(next, habit, workout.date, habit.target);

  for (const item of items)
    for (const { skill, step, reps } of openGoals(next, item.exercise))
      if (bestSet(item) >= reps) next = setStep(next, skill, step, true);

  return tasksOn(next, workout.date)
    .filter((task) => task.dir === 'gym' && !task.step)
    .reduce((p, task) => saveTask(p, { ...task, done: true }), next);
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
