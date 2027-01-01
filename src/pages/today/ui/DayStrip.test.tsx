// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it } from 'vitest';
import {
  cleanStart,
  examplePlanner,
  type Task,
} from '@/entities/planner/index.ts';
import DayStrip from './DayStrip.tsx';

const TODAY = '2026-12-29'; // Tuesday
const empty = { ...cleanStart(examplePlanner(TODAY), TODAY), habits: [] };

const task = (id: string, minutes?: number): Task => ({
  ...{ id, title: id, date: TODAY, time: null, dir: 'life', done: false },
  ...(minutes && { minutes }),
});
const strip = (tasks: Task[], day = TODAY) =>
  render(
    <MemoryRouter>
      <DayStrip planner={{ ...empty, tasks }} day={day} today={TODAY} />
    </MemoryRouter>,
  );
const button = () => screen.getByRole('button');

it('opens the load and the reports under its line', () => {
  strip([{ ...task('a'), done: true }, task('b')]);
  expect(button().textContent).not.toContain('50%');
  expect(button().textContent).toContain('1/2 tasks');
  expect(screen.queryByText('Day report')).toBeNull();
  fireEvent.click(button());
  expect(screen.getByText('50% done')).toBeTruthy();
  expect(button().getAttribute('aria-expanded')).toBe('true');
  expect(screen.getByText('Day report')).toBeTruthy();
});

it('warns of a day that holds too much while it is closed', () => {
  const { unmount } = strip([task('a', 60)]);
  expect(button().textContent).not.toContain('over');
  unmount();
  strip([task('a', 900), task('b', 900)]);
  expect(button().textContent).toMatch(/\d (h|min) over/);
});

it('has no score for an empty day, and a plan for a day ahead', () => {
  const { unmount } = strip([]);
  expect(button().textContent).toContain('No plan');
  unmount();
  strip([{ ...task('a'), date: '2026-12-30' }], '2026-12-30');
  expect(button().textContent).toContain('1 task');
  expect(button().textContent).not.toContain('%');
});
