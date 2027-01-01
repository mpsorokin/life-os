// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  changePlanner,
  cleanStart,
  currentPlanner,
  examplePlanner,
  runningEntry,
  usePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import {
  chooseFocusTask,
  idleTimer,
  pauseTimer,
  startTimer,
  timerStore,
} from '../model.ts';
import { FocusButton } from './FocusButton.tsx';
import { FocusStrip } from './FocusStrip.tsx';

const today = planDay(Date.now());
const task = (id: string): Task => ({
  ...{ id, title: `Task ${id}`, date: today, time: null, dir: 'life' },
  done: false,
});
const Page = () => (
  <>
    <FocusStrip planner={usePlanner(today)} />
    <FocusButton task={task('a')} />
  </>
);
const button = () =>
  screen.getByRole('button', { name: /focus.*(Task a|on|in focus)$/i });

beforeEach(() => {
  Element.prototype.scrollIntoView = vi.fn<() => void>();
  timerStore.set(idleTimer(50));
  changePlanner(() => ({
    ...cleanStart(examplePlanner(today), today),
    tasks: [task('a'), task('b')],
  }));
});

it('starts a session for the task with the chosen length', () => {
  chooseFocusTask('b'); // chosen in the card before
  render(<Page />);
  fireEvent.click(button());
  expect(timerStore.get()).toMatchObject({ task: 'a', length: 50 });
  expect(timerStore.get().endsAt).not.toBeNull();
  expect(button().textContent).toMatch(/^Focus · (50:00|49:5\d) left$/);
  expect(screen.getByText('Task a')).toBeTruthy();
  expect(runningEntry(currentPlanner())).toBeUndefined();
});

it('says that the session is paused, in words', () => {
  chooseFocusTask('a');
  startTimer();
  pauseTimer();
  render(<Page />);
  const paused = screen.getByRole('button', { name: /in focus, paused$/ });
  expect(paused.textContent).toBe('Focus · Paused');
  expect(screen.getByText('Focus paused')).toBeTruthy();
});

it.each([
  ['its own session', () => ({ task: 'a' })],
  ['the session of another task', () => ({ task: 'b' })],
  ['a break', () => ({ task: undefined, rest: true as const })],
])('leads to the timer during %s and changes nothing', (_, extra) => {
  startTimer();
  timerStore.set({ ...timerStore.get(), ...extra() });
  const before = timerStore.get();
  render(<Page />);
  fireEvent.click(button());
  expect(timerStore.get()).toEqual(before);
  expect(document.activeElement).toBe(
    screen.getByRole('button', { name: 'Pause' }),
  );
});
