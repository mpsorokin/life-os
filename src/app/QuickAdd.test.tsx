// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { beforeAll, beforeEach, expect, it } from 'vitest';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
} from '@/entities/planner/index.ts';
import { TaskEditor } from '@/features/edit-task/index.ts';
import { planDay, weekdayOf } from '@/shared/lib/index.ts';
import QuickAdd from './QuickAdd.tsx';

const today = planDay(Date.now());

beforeAll(() => {
  // What jsdom may not have
  if (!('showModal' in HTMLDialogElement.prototype))
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
      close(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
});

const start = () =>
  changePlanner(() => cleanStart(examplePlanner(today), today));
beforeEach(async () => {
  // The storage was emptied behind the back of the plan: the first change finds it out.
  start();
  await new Promise((resolve) => setTimeout(resolve));
  start();
  render(
    <>
      <QuickAdd />
      <TaskEditor />
    </>,
  );
});

const input = () => screen.getByLabelText<HTMLInputElement>('Quick add a task');
const write = (value: string) =>
  fireEvent.change(input(), { target: { value } });
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const add = (form: HTMLElement) =>
  fireEvent.click(within(form).getByRole('button', { name: 'Add' }));

it('plans a workout through the form, and keeps the text until it is saved', async () => {
  write('Gym tue 19:00');
  press('Plan as workout');
  await screen.findByRole('dialog');
  press('Close');
  expect(input().value).toBe('Gym tue 19:00');
  expect(currentPlanner().tasks).toEqual([]);

  press('Plan as workout');
  add(await screen.findByRole('dialog'));
  expect(input().value).toBe('');
  const [task, ...others] = currentPlanner().tasks;
  expect(others).toEqual([]);
  expect(task).toMatchObject({ title: 'Gym', time: '19:00', training: {} });
  expect(weekdayOf(task?.date ?? '')).toBe(2);
  expect(task).not.toHaveProperty('onSaved');
});

it('takes the repeat along', async () => {
  write('Gym every tue 19:00');
  press('Plan as workout');
  add(await screen.findByRole('dialog'));
  expect(currentPlanner().repeats).toMatchObject([
    { rule: { unit: 'week', days: [2] }, task: { training: {} } },
  ]);
});

it('adds an ordinary task on Enter, and offers no workout for the others', () => {
  write('Gym tue 19:00');
  fireEvent.submit(input());
  expect(currentPlanner().tasks[0]).not.toHaveProperty('training');
  write('Call tue 19:00');
  expect(screen.queryByText('Plan as workout')).toBeNull();
});
