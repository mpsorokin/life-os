// Workouts and weight
import { addDays, weekOf } from '@/shared/lib/index.ts';
import { findSkill, setStep } from './skills.ts';
import type { Exercise, Planner, Workout } from './types.ts';
import { setMark, upsert } from './planner.ts';

// The result that closes a skill step (GYM_GOALS in the prototype)
const GOALS = [
  { exercise: 'Подтягивания', reps: 5, skill: 'pullups', step: 'pullups-0' },
  { exercise: 'Подтягивания', reps: 10, skill: 'pullups', step: 'pullups-1' },
  { exercise: 'Брусья', reps: 8, skill: 'dips', step: 'dips-0' },
  { exercise: 'Брусья', reps: 15, skill: 'dips', step: 'dips-1' },
  { exercise: 'Отжимания', reps: 20, skill: 'pushups', step: 'pushups-0' },
  { exercise: 'Отжимания', reps: 30, skill: 'pushups', step: 'pushups-1' },
  { exercise: 'Приседания', reps: 30, skill: 'squats', step: 'squats-0' },
  { exercise: 'Приседания', reps: 50, skill: 'squats', step: 'squats-1' },
];

const isOpenGoal = (planner: Planner, goal: (typeof GOALS)[number]) =>
  findSkill(planner, goal.skill)?.steps.some(
    (step) => step.id === goal.step && !step.done,
  ) ?? false;

export const goalFor = (planner: Planner, exercise: string) =>
  GOALS.find((g) => g.exercise === exercise && isOpenGoal(planner, g))?.reps;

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
  name: 'Тренировка',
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

  const habit = next.habits.find((h) => h.name.trim().toLowerCase() === 'зал');
  if (habit) next = setMark(next, habit, workout.date, habit.target);

  for (const item of items)
    for (const goal of GOALS)
      if (
        goal.exercise === item.exercise &&
        bestSet(item) >= goal.reps &&
        isOpenGoal(next, goal)
      )
        next = setStep(next, goal.skill, goal.step, true);

  return {
    ...next,
    tasks: next.tasks.map((task) =>
      task.dir === 'gym' && !task.step && task.date === workout.date
        ? { ...task, done: true }
        : task,
    ),
  };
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
