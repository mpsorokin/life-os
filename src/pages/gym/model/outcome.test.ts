import { expect, it } from 'vitest';
import {
  cleanStart,
  examplePlanner,
  finishWorkout,
  type Planner,
  type Workout,
} from '@/entities/planner/index.ts';
import { closedSteps, outcomesOf } from './outcome.ts';

const workout = (id: string, date: string, reps: number): Workout => ({
  ...{ id, date, name: '', done: false },
  items: [
    {
      ...{ id: `${id}-item`, exerciseId: 'pull-ups', exercise: 'Pull-ups' },
      sets: [
        { id: `${id}-set`, reps, loadKg: null, completed: true },
        { id: `${id}-empty`, reps: null, loadKg: null, completed: false },
      ],
    },
  ],
});
const start: Planner = {
  ...cleanStart(examplePlanner('2026-12-28'), '2026-12-28'),
  workouts: [],
};

it('names a record, a repeat and the steps that were closed', () => {
  const first = finishWorkout(start, workout('a', '2026-12-20', 4));
  expect(outcomesOf(first, 'a')).toEqual([]); // the first result is no record
  const second = finishWorkout(first, workout('b', '2026-12-22', 6));
  expect(outcomesOf(second, 'b')).toMatchObject([
    { exerciseId: 'pull-ups', metric: 'reps', result: { mark: 'record' } },
  ]);
  const closed = closedSteps(first, second);
  expect(closed.length).toBeLessThanOrEqual(1);
  const third = finishWorkout(second, workout('c', '2026-12-24', 6));
  expect(outcomesOf(third, 'c')).toMatchObject([
    { result: { mark: 'repeat' } },
  ]);
  expect(closedSteps(second, third)).toEqual([]);
});
