// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { createElement } from 'react';
import { beforeEach, expect, it } from 'vitest';
import { toDay } from '@/shared/lib/index.ts';
import { Toast } from '@/shared/ui/index.ts';
import { removeTask, saveTask } from '../planner.ts';
import { changePlanner, changeWithUndo, usePlanner } from './store.ts';

const TODAY = toDay(new Date());

function Titles() {
  const { tasks } = usePlanner(TODAY);
  return createElement(
    'ul',
    null,
    tasks
      .filter((task) => task.id.startsWith('own'))
      .map((task) => createElement('li', { key: task.id }, task.title)),
  );
}
const add = (id: string, title: string) =>
  changePlanner((planner) =>
    saveTask(planner, {
      id,
      title,
      date: null,
      time: null,
      dir: 'life',
      done: false,
    }),
  );
const shown = () => screen.queryAllByRole('listitem').map((li) => li.innerHTML);
const undo = () => screen.queryByRole('button', { name: 'Undo' });

beforeEach(() => {
  render(
    createElement('div', null, createElement(Titles), createElement(Toast)),
  );
});

it('undoes a removal', async () => {
  add('own-1', 'First');
  changeWithUndo((planner) => removeTask(planner, 'own-1'), 'Removed');
  await screen.findByText('Removed');
  expect(shown()).toEqual([]);
  const button = undo();
  if (!button) throw new Error('nothing to press');
  fireEvent.click(button);
  expect(shown()).toEqual(['First']);
  expect(undo()).toBeNull();
});

it('does not offer to undo what would take a later change along', async () => {
  add('own-1', 'First');
  changeWithUndo((planner) => removeTask(planner, 'own-1'), 'Removed');
  await screen.findByText('Removed');
  add('own-2', 'Second');
  await screen.findByText('Second');
  expect(undo()).toBeNull();
});
