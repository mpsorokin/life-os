// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it } from 'vitest';
import {
  changePlanner,
  examplePlanner,
  startEntry,
  tasksOn,
  usePlanner,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import { idleTimer, timerStore } from '../model.ts';
import { FocusCard } from './FocusCard.tsx';

const today = planDay(Date.now());
const Card = () => <FocusCard planner={usePlanner(today)} today={today} />;
const select = () =>
  screen.getByRole<HTMLSelectElement>('combobox', {
    name: 'Task to focus on',
  });

beforeEach(() => timerStore.set(idleTimer(25)));

it('keeps No task while a task is being tracked, with another length too', () => {
  const planner = examplePlanner(today);
  const task = tasksOn(planner, today).find(({ done }) => !done);
  if (!task) throw new Error('The example has no open task today');
  changePlanner(() =>
    startEntry(
      planner,
      { id: 'entry', project: null, note: '', task: task.id },
      Date.now(),
    ),
  );
  render(<Card />);
  expect(select().value).toBe(task.id);
  fireEvent.change(select(), { target: { value: '' } });
  expect(select().value).toBe('');
  fireEvent.click(screen.getByText('50 min'));
  expect(select().value).toBe('');
  fireEvent.click(screen.getByRole('button', { name: 'Start focus' }));
  expect(timerStore.get()).toMatchObject({ length: 50, task: null });
  expect(screen.queryByText(task.title)).toBeNull();
});
