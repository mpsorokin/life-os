import { expect, it } from 'vitest';
import { examplePlanner } from './example.ts';
import {
  finishWorkout,
  goalFor,
  newWorkout,
  pastWorkouts,
  setWeight,
  weightAverage,
} from './gym.ts';
import { findSkill } from './skills.ts';

const TODAY = '2026-12-24';
const planner = examplePlanner(TODAY);

it('a new workout takes the exercises of the last one without reps', () => {
  const workout = newWorkout(planner, 'w', TODAY);
  expect(workout.items.map((i) => i.exercise)).toEqual(
    pastWorkouts(planner)[0]?.items.map((i) => i.exercise),
  );
  expect(workout.items.flatMap((i) => i.sets).every((s) => s === null)).toBe(
    true,
  );
});

it('a finished one marks the habit, the skill step and the linked task', () => {
  const next = finishWorkout(planner, {
    ...newWorkout(planner, 'w', TODAY),
    items: [
      { exercise: 'Pull-ups', sets: [10, null, 8] },
      { exercise: 'Dips', sets: [null, null, null] },
    ],
  });
  expect(next.workouts.find((w) => w.id === 'w')).toMatchObject({
    done: true,
    items: [{ exercise: 'Pull-ups', sets: [10, 8] }],
  });
  expect(next.marks[TODAY]?.gym).toBe(1);
  expect(findSkill(next, 'pullups')?.steps.every((s) => s.done)).toBe(true);
  expect(next.tasks.find((t) => t.id === 'd')?.done).toBe(true);
});

it('a task with a goal stays open without the result', () => {
  const next = finishWorkout(planner, {
    ...newWorkout(planner, 'w', TODAY),
    items: [{ exercise: 'Pull-ups', sets: [6] }],
  });
  expect(next.tasks.find((t) => t.id === 'd')?.done).toBe(false);
});

it('knows the habit and the exercises by their Russian names too', () => {
  const russian = {
    ...planner,
    habits: planner.habits.map((h) =>
      h.id === 'gym' ? { ...h, id: 'own', name: 'Зал' } : h,
    ),
  };
  expect(goalFor(russian, 'подтягивания')).toBe(10);
  const next = finishWorkout(russian, {
    ...newWorkout(russian, 'w', TODAY),
    items: [{ exercise: 'Подтягивания', sets: [10] }],
  });
  expect(next.marks[TODAY]?.own).toBe(1);
  expect(goalFor(next, 'Pull-ups')).toBeUndefined();
});

it('works out the average weight and removes an entry', () => {
  const empty = { ...planner, weights: {} };
  expect(weightAverage(empty, TODAY)).toBeNull();
  const two = setWeight(setWeight(empty, TODAY, 80), '2026-12-20', 82);
  expect(weightAverage(two, TODAY)).toBe(81);
  expect(setWeight(two, TODAY, null).weights).toEqual({ '2026-12-20': 82 });
});
