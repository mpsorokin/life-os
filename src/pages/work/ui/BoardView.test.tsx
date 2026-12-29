// @vitest-environment jsdom
// The board without dragging: the menus of a card and of a column
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import { TaskEditor } from '@/features/edit-task/index.ts';
import { Toast } from '@/shared/ui/index.ts';
import BoardView from './BoardView.tsx';

let isNarrow = false;
vi.stubGlobal('matchMedia', () => ({
  matches: isNarrow,
  addEventListener: () => {},
  removeEventListener: () => {},
}));
vi.stubGlobal('CSS', { escape: (text: string) => text });
const today = planDay(Date.now());

beforeEach(() => {
  isNarrow = false;
  changePlanner(() => ({ ...examplePlanner(today), example: false }));
});

function open() {
  const router = createMemoryRouter(
    [{ path: '/work', element: <BoardView /> }],
    { initialEntries: ['/work'] },
  );
  render(
    <>
      <RouterProvider router={router} />
      <TaskEditor />
      <Toast />
    </>,
  );
}
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));
const cards = (column: string) =>
  within(screen.getByRole('region', { name: column }))
    .getAllByRole('listitem')
    .map(({ dataset }) => dataset.card);
const linked = () => {
  const { tasks, trees } = currentPlanner();
  const task = tasks.find(({ id }) => id === 'c');
  const step = trees
    .flatMap(({ skills }) => skills.flatMap(({ steps }) => steps))
    .find(({ id }) => id === task?.step?.step);
  if (!task || !step) throw new Error('no linked task');
  return { task, step };
};

it('closes a linked task with its step and brings both back', () => {
  open();
  const before = cards('To do');
  expect(before).toContain('c');
  press(`Move: ${linked().task.title}`);
  const menu = within(screen.getByRole('dialog'));
  expect(menu.queryByRole('button', { name: /^To do/ })).toBeNull();
  press('Done · completes task and step');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(cards('To do')).not.toContain('c');
  expect(linked()).toMatchObject({
    task: { done: true },
    step: { done: true },
  });

  press('Undo');
  expect(cards('To do')).toEqual(before);
  expect(linked()).toMatchObject({
    task: { done: false },
    step: { done: false },
  });
});

it('puts a moved card on top of the other column', () => {
  open();
  const [first] = cards('To do');
  const { title } = currentPlanner().tasks.find(({ id }) => id === first) ?? {};
  press(`Move: ${title}`);
  press('In progress');
  expect(cards('In progress')[0]).toBe(first);
});

it('names the column a new card goes to, whatever day is chosen', async () => {
  open();
  press('Add to “In progress”');
  const form = within(await screen.findByRole('dialog', { name: 'New task' }));
  expect(form.getByText('Board · In progress')).toBeTruthy();
  fireEvent.click(form.getByRole('button', { name: 'Day' }));
  expect(form.getByText('Board · In progress')).toBeTruthy();
  fireEvent.change(form.getByLabelText('What to do'), {
    target: { value: 'A new card' },
  });
  fireEvent.click(form.getByRole('button', { name: 'Add' }));
  const added = currentPlanner().tasks.find(
    ({ title }) => title === 'A new card',
  );
  expect(cards('In progress')).toContain(added?.id);
  expect(added).not.toHaveProperty('onBoard');
});

it('repeats Add under the cards only where they are many', () => {
  open();
  expect(screen.getByRole('button', { name: 'Add a task to “To do”' }));
  expect(
    screen.queryByRole('button', { name: 'Add a task to “In progress”' }),
  ).toBeNull();
});

it('lists the columns with their numbers where only one fits', () => {
  isNarrow = true;
  open();
  const { length } = cards('In progress');
  press('To do');
  const menu = within(screen.getByRole('dialog', { name: 'Columns' }));
  expect(
    menu.getByRole('button', { name: /^To do/ }).getAttribute('aria-current'),
  ).toBe('true');
  expect(menu.getByRole('button', { name: /^In progress/ }).textContent).toBe(
    `In progress${length}`,
  );
  press(/^Close/);
  expect(screen.queryByRole('button', { name: /^Add .*“Done”/ })).toBe(null);
});
