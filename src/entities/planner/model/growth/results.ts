// Results in the gym that close the steps of a skill, in the order of the steps.
import { doneSets } from './sets.ts';
import { findSkill } from './skills.ts';
import type { Planner, WorkoutItem } from '../types.ts';

// Names are compared in lower case.
const GOALS = [
  {
    skill: 'pullups',
    names: ['pull-ups', 'pullups'],
    reps: [5, 10],
  },
  { skill: 'dips', names: ['dips'], reps: [8, 15] },
  {
    skill: 'pushups',
    names: ['push-ups', 'pushups'],
    reps: [20, 30],
  },
  { skill: 'squats', names: ['squats'], reps: [30, 50] },
];

const isOneOf = (names: string[], exercise: string) =>
  names.includes(exercise.trim().toLowerCase());

// The most reps in a set, whatever the weight
export const bestSet = (item: WorkoutItem | undefined) =>
  Math.max(0, ...doneSets(item).map(({ reps }) => reps ?? 0));

// Steps the exercise can still close, and the reps each of them takes
export function openResults(planner: Planner, exercise: string) {
  const goal = GOALS.find(({ names }) => isOneOf(names, exercise));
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
          (item) => isOneOf(goal.names, item.exercise) && bestSet(item) >= reps,
        ),
    )
  );
}
