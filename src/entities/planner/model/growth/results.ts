// Results in the gym that close the steps of a skill, in the order of the steps.
import { doneSets } from './sets.ts';
import { findSkill } from './skills.ts';
import type { Planner, WorkoutItem } from '../types.ts';

// `exercise` is an id of the catalogue, so another name of it changes nothing.
const GOALS = [
  { skill: 'pullups', exercise: 'pull-ups', reps: [5, 10] },
  { skill: 'dips', exercise: 'dips', reps: [8, 15] },
  { skill: 'pushups', exercise: 'push-ups', reps: [20, 30] },
  { skill: 'squats', exercise: 'squats', reps: [30, 50] },
];

// The most reps in a set, whatever the weight, but not with one that may have made it
// easier, such as a counterweight
export const bestSet = (item: WorkoutItem | undefined) =>
  item?.loadUnclear
    ? 0
    : Math.max(0, ...doneSets(item).map(({ reps }) => reps ?? 0));

// Steps the exercise can still close, and the reps each of them takes
export function openResults(planner: Planner, exerciseId: string) {
  const goal = GOALS.find(({ exercise }) => exercise === exerciseId);
  if (!goal) return [];
  const { skill } = goal;
  const open = findSkill(planner, skill)?.steps.filter((step) => !step.done);
  return goal.reps
    .map((reps, i) => ({ skill, step: `${skill}-${i}`, reps }))
    .filter(({ step }) => open?.some(({ id }) => id === step));
}

// Whether a finished workout has reached the result of the step
export function isProved(planner: Planner, skill: string, step: string) {
  const goal = GOALS.find((other) => other.skill === skill);
  const reps = goal?.reps.find((_, i) => step === `${skill}-${i}`);
  return (
    goal !== undefined &&
    reps !== undefined &&
    planner.workouts.some(
      ({ done, items }) =>
        done &&
        items.some(
          (item) => item.exerciseId === goal.exercise && bestSet(item) >= reps,
        ),
    )
  );
}
