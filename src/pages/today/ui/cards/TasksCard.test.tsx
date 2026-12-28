// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { expect, it, vi } from 'vitest';
import { newCard } from '@/entities/account/index.ts';
import {
  cleanStart,
  examplePlanner,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';

vi.stubGlobal('matchMedia', () => ({
  matches: false,
  addEventListener: () => {},
}));
const { default: TasksCard } = await import('./TasksCard.tsx');

const TODAY = '2026-12-24';
const NEXT = '2026-12-25';
const empty = cleanStart(examplePlanner(TODAY), TODAY);
const tasksFor = (date: string, count: number, done = 0): Task[] =>
  Array.from({ length: count }, (_, i) => ({
    id: `${date}-${i}`,
    title: `Task ${i + 1}`,
    date,
    time: null,
    dir: 'life',
    done: i < done,
  }));
const card = (tasks: Task[], day = TODAY) => {
  const planner: Planner = { ...empty, tasks };
  return (
    <MemoryRouter>
      <TasksCard
        planner={planner}
        day={day}
        today={TODAY}
        now={new Date(`${TODAY}T12:00`)}
        onOpen={() => {}}
        card={newCard('tasks')}
      />
    </MemoryRouter>
  );
};
const titles = () =>
  screen.getAllByRole('checkbox').map((box) => box.getAttribute('aria-label'));
const arrow = (name: string) =>
  screen.getByRole<HTMLButtonElement>('button', { name });

it('shows five tasks on a page and keeps open ones first', () => {
  render(card(tasksFor(TODAY, 7, 2)));
  expect(titles()).toEqual(['Task 3', 'Task 4', 'Task 5', 'Task 6', 'Task 7']);
  expect(screen.getByText('2 of 7')).toBeTruthy();
  expect(arrow('Previous page').disabled).toBe(true);
  fireEvent.click(arrow('Next page'));
  expect(titles()).toEqual(['Task 1', 'Task 2']);
  expect(screen.getByRole('status').textContent).toBe('2 / 2');
  expect(arrow('Next page').disabled).toBe(true);
});

it('has no pages for five tasks', () => {
  render(card(tasksFor(TODAY, 5)));
  expect(titles()).toHaveLength(5);
  expect(screen.queryByRole('button', { name: 'Next page' })).toBeNull();
});

it('goes back when the last page is gone, and to the first one on another day', () => {
  const tasks = [...tasksFor(TODAY, 11), ...tasksFor(NEXT, 6)];
  const { rerender } = render(card(tasks));
  fireEvent.click(arrow('Next page'));
  fireEvent.click(arrow('Next page'));
  expect(titles()).toHaveLength(1);
  rerender(card(tasks.filter(({ id }) => id !== `${TODAY}-10`)));
  expect(screen.getByRole('status').textContent).toBe('2 / 2');
  rerender(card(tasks, NEXT));
  expect(screen.getByRole('status').textContent).toBe('1 / 2');
});

it('leads to the report of the day, but not for a day ahead', () => {
  const link = (name: string) =>
    screen.queryByRole('link', { name })?.getAttribute('href');
  const { rerender } = render(card(tasksFor(TODAY, 1, 1)));
  expect(link('Day report')).toBe(`/insights?period=day&day=${TODAY}`);
  rerender(card(tasksFor(NEXT, 1), NEXT));
  expect(link('Day report')).toBeUndefined();
});
