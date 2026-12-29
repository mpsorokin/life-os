// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { newCard } from '@/entities/account/index.ts';
import {
  cleanStart,
  examplePlanner,
  type Planner,
  type Task,
} from '@/entities/planner/index.ts';

let isPhone = false;
vi.stubGlobal('matchMedia', () => ({
  matches: isPhone,
  addEventListener: () => {},
  removeEventListener: () => {},
}));
afterEach(() => {
  isPhone = false;
});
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
const card = (tasks: Task[], day = TODAY, isCompact = false) => {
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
        isCompact={isCompact}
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

it('shows three open tasks on a phone in the compact look, and all by pages', () => {
  isPhone = true;
  render(card(tasksFor(TODAY, 7, 2), TODAY, true));
  expect(titles()).toEqual(['Task 3', 'Task 4', 'Task 5']);
  fireEvent.click(arrow('Show all 7'));
  expect(titles()).toHaveLength(5);
  expect(arrow('Next page').disabled).toBe(false);
  fireEvent.click(arrow('Show fewer'));
  expect(titles()).toHaveLength(3);
});

it('folds nothing on a computer or without the compact look', () => {
  const { rerender } = render(card(tasksFor(TODAY, 5), TODAY, true));
  expect(titles()).toHaveLength(5);
  isPhone = true;
  rerender(card(tasksFor(TODAY, 5)));
  expect(titles()).toHaveLength(5);
});

it('gives the focus to the task that takes the place of a closed one', () => {
  isPhone = true;
  const tasks = tasksFor(TODAY, 5);
  const closed = (ids: number[]) =>
    card(
      [
        ...tasks.filter((_, i) => !ids.includes(i)),
        ...tasks.flatMap((t, i) =>
          ids.includes(i) ? { ...t, done: true } : [],
        ),
      ],
      TODAY,
      true,
    );
  const { rerender } = render(closed([]));
  const focused = () => document.activeElement?.getAttribute('aria-label');
  screen.getByRole('checkbox', { name: 'Task 3' }).focus();
  rerender(closed([2]));
  expect(focused()).toBe('Task 4');
  rerender(closed([2, 3]));
  expect(focused()).toBe('Task 5');
});

it('names the next task in its row', () => {
  const at = (id: string, time: string): Task[] =>
    tasksFor(TODAY, 1).map((task) => ({ ...task, id, title: id, time }));
  render(card([...at('Past', '09:00'), ...at('Soon', '15:00')], TODAY, true));
  expect(screen.getByText('Next').closest('button')?.textContent).toContain(
    'Soon',
  );
});
