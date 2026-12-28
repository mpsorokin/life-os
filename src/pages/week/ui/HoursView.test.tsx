// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import { calendarStore } from '@/entities/account/index.ts';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import HoursView from './HoursView.tsx';

const today = '2026-12-24'; // Thursday
const task: Task = {
  ...{ id: 'call', title: 'Call', date: today, time: '10:00' },
  ...{ dir: 'life', done: false, minutes: 60 },
};

function Week() {
  return (
    <HoursView
      planner={usePlanner(today)}
      day={today}
      today={today}
      now={new Date(2026, 11, 24, 9, 0)}
      calendar={calendarStore.get()}
      visible={(tasks) => tasks}
      hasPlans={() => true}
    />
  );
}
const open = (...tasks: Task[]) => {
  changePlanner(() => ({
    ...cleanStart(examplePlanner(today), today),
    tasks,
  }));
  render(<Week />, { wrapper: MemoryRouter });
};
const block = () => screen.getByRole('button', { name: /^Call, / });
const press = (key: string, shiftKey = false) =>
  fireEvent.keyDown(block(), { key, shiftKey });
const stored = () => currentPlanner().tasks.find(({ id }) => id === 'call');

it('moves a task by the arrows and changes its length with Shift', () => {
  open(task);
  const { step } = calendarStore.get();
  press('ArrowDown');
  expect(stored()?.time).toBe(`10:${String(step).padStart(2, '0')}`);
  press('ArrowUp');
  press('ArrowRight');
  expect(stored()).toMatchObject({ date: '2026-12-25', time: '10:00' });
  press('ArrowDown', true);
  expect(stored()).toMatchObject({ time: '10:00', minutes: 60 + step });
});

it('does not take a task out of the week that is shown', () => {
  open({ ...task, date: '2026-12-27' }); // Sunday
  press('ArrowRight');
  expect(stored()?.date).toBe('2026-12-27');
});

it('keeps tasks without an hour, for the week and without a date apart', () => {
  open(
    { ...task, time: null },
    { ...task, id: 'week', title: 'Tidy', date: null, week: '2026-12-21' },
    { ...task, id: 'some', title: 'Idea', date: null, time: null },
  );
  const inside = (name: string) => within(screen.getByRole('region', { name }));
  expect(inside('Week by the hour').getByText(/Call/)).toBeTruthy();
  expect(inside('For the week').getByText(/Tidy/)).toBeTruthy();
  expect(inside('Inbox').getByText(/Idea/)).toBeTruthy();
  expect(inside('Inbox').queryByText(/Tidy/)).toBeNull();
});
