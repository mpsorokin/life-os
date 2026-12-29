// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { expect, it } from 'vitest';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
  type Project,
  type Task,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import { editedTask, editTask, newEvent } from '../model.ts';
import TaskDialog from './TaskDialog.tsx';

const today = planDay(Date.now());
const project: Project = {
  id: 'cafe',
  name: 'Café',
  client: '',
  color: '#123456',
  rate: null,
  currency: 'USD',
  archived: false,
  columns: [
    { id: 'plan', name: 'Plan', stage: 'todo' },
    { id: 'review', name: 'Review', stage: 'doing' },
    { id: 'live', name: 'Live', stage: 'done' },
  ],
};
const task: Task = {
  id: 'menu',
  title: 'Menu',
  date: today,
  time: null,
  dir: 'front',
  done: false,
  project: 'cafe',
};

const stored = () => currentPlanner().tasks.find(({ id }) => id === 'menu');
function open(own: Task, onBoard?: boolean) {
  changePlanner(() => ({
    ...cleanStart(examplePlanner(today), today),
    projects: [project],
    tasks: [own],
  }));
  render(<TaskDialog />);
  act(() => {
    editTask({ ...own, onBoard });
  });
}
const choose = (value: string) => {
  fireEvent.change(screen.getByLabelText('Column on the board'), {
    target: { value },
  });
  fireEvent.click(screen.getByRole('button', { name: 'Save' }));
};

it('moves a card to another column of its project', () => {
  open(task);
  choose('review');
  expect(stored()).toMatchObject({
    column: 'review',
    doing: true,
    done: false,
  });
  expect(stored()).not.toHaveProperty('onBoard');
  act(() => {
    editTask(stored() ?? task);
  });
  choose('live');
  expect(stored()?.done).toBe(true);
  act(() => {
    editTask(stored() ?? task);
  });
  choose('plan');
  expect(stored()).toMatchObject({ column: 'plan', doing: false, done: false });
});

it('asks for a column without a project only from the board', () => {
  const own = { ...task, project: undefined };
  open(own);
  expect(screen.queryByLabelText('Column on the board')).toBeNull();
  act(() => {
    editedTask.set(null);
  });
  act(() => {
    editTask({ ...own, onBoard: true });
  });
  choose('doing');
  expect(stored()?.doing).toBe(true);
});

it('says next to the field why it cannot be saved', () => {
  open(task);
  expect(screen.queryByRole('alert')).toBeNull();
  const name = screen.getByLabelText('What to do');
  fireEvent.change(name, { target: { value: ' ' } });
  expect(name.getAttribute('aria-describedby')).toBe(
    screen.getByRole('alert').id,
  );
  fireEvent.click(screen.getByRole('button', { name: 'Cancel' }));
  expect(stored()).toEqual(task);
});

it('says it of an event only once something was typed', () => {
  open(task);
  act(() => {
    newEvent('event', { title: '', dir: 'life', date: today, time: '10:00' });
  });
  const name = screen.getByLabelText('What it is');
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.change(name, { target: { value: 'Call' } });
  fireEvent.change(name, { target: { value: '' } });
  expect(name.getAttribute('aria-describedby')).toBe(
    screen.getByRole('alert').id,
  );
});
