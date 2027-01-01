// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { expect, it, vi } from 'vitest';
import {
  cleanStart,
  examplePlanner,
  itemOf,
  type Workout,
  type WorkoutItem,
} from '@/entities/planner/index.ts';
import ExerciseBlock from './ExerciseBlock.tsx';
import type { ChangeItems } from './Exercises.tsx';

const today = '2026-12-24';
const past: Workout = {
  ...{ id: 'past', date: '2026-12-22', name: 'Past', done: true },
  items: [itemOf('old', 'Bench press', [8, 6], 40)],
};
const planner = {
  ...cleanStart(examplePlanner(today), today),
  workouts: [past],
};
const onMark = vi.fn();
let items: WorkoutItem[] = [];

const blockOf = (item: WorkoutItem, onChange: ChangeItems) => (
  <ul>
    <ExerciseBlock
      planner={planner}
      workout={{ ...past, id: 'now', date: today, done: false, items }}
      item={item}
      units="kg"
      canLink
      onChange={onChange}
      onMark={onMark}
      onRemove={() => {}}
    />
  </ul>
);
function start(...reps: (number | null)[]) {
  const first = itemOf('new', 'Bench press', reps);
  items = [first, itemOf('other', 'Pull-ups', [null])];
  const onChange: ChangeItems = (change) => {
    items = change(items);
    rerender(blockOf(items[0] ?? first, onChange));
  };
  const { rerender } = render(blockOf(first, onChange));
}
const sets = () =>
  items[0]?.sets.map(({ reps, loadKg, completed }) => [
    reps,
    loadKg,
    completed,
  ]);
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });

it('takes the weight with a comma and lets a set be done only with reps', () => {
  start(null, null);
  const done = screen.getByRole<HTMLButtonElement>('checkbox', {
    name: 'Bench press, set 1, done',
  });
  type('Bench press, set 1, weight, kg', '42,5');
  expect(done.disabled).toBe(true);
  type('Bench press, set 1, reps', '8');
  fireEvent.click(done);
  expect(sets()).toEqual([
    [8, 42.5, true],
    [null, null, false],
  ]);
  expect(onMark).toHaveBeenLastCalledWith('new-0', true);
});

it('shows the previous sets once and only copies at exercise level', () => {
  start(null, null);
  expect(screen.getByText('Last time 8 × 40 kg, 6 × 40 kg')).toBeTruthy();
  expect(screen.queryByRole('button', { name: /use last/i })).toBeNull();
  expect(sets()).toEqual([
    [null, null, false],
    [null, null, false],
  ]);
  press('Bench press: copy last time');
  expect(sets()).toEqual([
    [8, 40, false],
    [6, 40, false],
  ]);
});

it('folds once the last set is done and opens again', () => {
  start(8, null);
  type('Bench press, set 2, reps', '6');
  fireEvent.click(
    screen.getByRole('checkbox', { name: 'Bench press, set 2, done' }),
  );
  expect(screen.queryByLabelText('Bench press, set 1, reps')).toBeNull();
  press('Sets: Bench press');
  expect(screen.getByLabelText('Bench press, set 1, reps')).toBeTruthy();
});

it('adds and removes a set, makes a superset and splits it', () => {
  start(null);
  press('Bench press: add a set');
  expect(sets()).toHaveLength(2);
  press('Remove: Bench press, set 1');
  expect(items[0]?.sets.map(({ id }) => id)).not.toContain('new-0');
  press('Bench press: superset');
  press('With Pull-ups');
  expect(items[0]?.groupId).toBeTruthy();
  expect(items[1]?.groupId).toBe(items[0]?.groupId);
  press('Bench press: split the superset');
  expect(items.some(({ groupId }) => groupId !== undefined)).toBe(false);
});
