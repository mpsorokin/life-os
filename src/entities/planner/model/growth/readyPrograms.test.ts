import { expect, it } from 'vitest';
import { plannerError } from '../data/check.ts';
import { examplePlanner } from '../data/example.ts';
import type { Planner } from '../types.ts';
import {
  exercisesNamed,
  exercisesOf,
  findExercise,
  isBuiltIn,
  removeExercise,
  saveExercise,
} from './catalogue.ts';
import { addReadyProgram, READY_PROGRAMS } from './readyPrograms.ts';

const planner = examplePlanner('2026-12-24');
const ids = () => {
  let n = 0;
  return () => `new-${++n}`;
};
const withOwn = (id: string, name: string): Planner => ({
  ...planner,
  exercises: [{ id, name, aliases: [], muscle: null, measure: 'reps' }],
});

it('every program becomes a template with all of its exercises', () => {
  for (const program of READY_PROGRAMS) {
    const next = addReadyProgram(planner, program, ids());
    const added = next.workoutTemplates.at(-1);
    expect(added?.items.map(({ exerciseId }) => exerciseId)).toEqual(
      program.items.map(([id]) => id),
    );
    expect(added?.items.every((item) => isBuiltIn(item.exerciseId))).toBe(true);
    expect(added?.items.map(({ sets }) => sets.length)).toEqual(
      program.items.map(([, sets]) => sets),
    );
    expect(next.exercises).toBe(planner.exercises);
    expect(plannerError(next)).toBeNull();
  }
});

it('an exercise the user had before the app got it stays the only one', () => {
  const plan = withOwn('own:hammer', 'Hammer curl');
  expect(findExercise(plan, 'hammer-curls')).toBeUndefined();
  expect(exercisesNamed(plan, 'hammer curl')).toHaveLength(1);
  const pull = READY_PROGRAMS.find(({ name }) => name === 'Pull Day');
  if (!pull) throw new Error('No such program');
  const added = addReadyProgram(plan, pull, ids()).workoutTemplates.at(-1);
  expect(added?.items.at(-1)).toMatchObject({
    ...{ exerciseId: 'own:hammer', exercise: 'Hammer curl' },
  });

  // It can take the right name, and the built-in one is back when it is gone.
  const [own] = plan.exercises;
  if (!own) throw new Error('No exercise');
  const renamed = saveExercise(plan, { ...own, name: 'Hammer Curls' });
  expect(findExercise(renamed, 'own:hammer')?.name).toBe('Hammer Curls');
  expect(
    findExercise(removeExercise(plan, own.id), 'hammer-curls'),
  ).toBeTruthy();
});

it('a changed built-in exercise is not taken for one of the user', () => {
  const deadlift = findExercise(planner, 'deadlift');
  if (!deadlift) throw new Error('No exercise');
  const next = saveExercise(planner, { ...deadlift, name: 'Dead lift' });
  expect(exercisesOf(next)).toHaveLength(exercisesOf(planner).length);
});
