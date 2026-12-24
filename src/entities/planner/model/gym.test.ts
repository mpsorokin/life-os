import { expect, it } from 'vitest';
import { examplePlanner } from './example.ts';
import {
  finishWorkout,
  newWorkout,
  pastWorkouts,
  setWeight,
  weightAverage,
} from './gym.ts';
import { findSkill } from './skills.ts';

const TODAY = '2026-12-24';
const planner = examplePlanner(TODAY);

it('новая тренировка берёт упражнения из прошлой без повторений', () => {
  const workout = newWorkout(planner, 'w', TODAY);
  expect(workout.items.map((i) => i.exercise)).toEqual(
    pastWorkouts(planner)[0]?.items.map((i) => i.exercise),
  );
  expect(workout.items.flatMap((i) => i.sets).every((s) => s === null)).toBe(
    true,
  );
});

it('законченная отмечает привычку, шаг навыка и связанное дело', () => {
  const next = finishWorkout(planner, {
    ...newWorkout(planner, 'w', TODAY),
    items: [
      { exercise: 'Подтягивания', sets: [10, null, 8] },
      { exercise: 'Брусья', sets: [null, null, null] },
    ],
  });
  expect(next.workouts.find((w) => w.id === 'w')).toMatchObject({
    done: true,
    items: [{ exercise: 'Подтягивания', sets: [10, 8] }],
  });
  expect(next.marks[TODAY]?.gym).toBe(1);
  expect(findSkill(next, 'pullups')?.steps.every((s) => s.done)).toBe(true);
  expect(next.tasks.find((t) => t.id === 'd')?.done).toBe(true);
});

it('дело с целью остаётся открытым, если результата нет', () => {
  const next = finishWorkout(planner, {
    ...newWorkout(planner, 'w', TODAY),
    items: [{ exercise: 'Подтягивания', sets: [6] }],
  });
  expect(next.tasks.find((t) => t.id === 'd')?.done).toBe(false);
});

it('считает средний вес и удаляет запись', () => {
  const empty = { ...planner, weights: {} };
  expect(weightAverage(empty, TODAY)).toBeNull();
  const two = setWeight(setWeight(empty, TODAY, 80), '2026-12-20', 82);
  expect(weightAverage(two, TODAY)).toBe(81);
  expect(setWeight(two, TODAY, null).weights).toEqual({ '2026-12-20': 82 });
});
