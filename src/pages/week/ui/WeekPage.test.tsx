// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter, Route, Routes } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  changePlanner,
  cleanStart,
  examplePlanner,
  type Task,
} from '@/entities/planner/index.ts';

let isPhone = true;
vi.stubGlobal('matchMedia', () => ({
  matches: isPhone,
  addEventListener: () => {},
  removeEventListener: () => {},
}));
const { default: WeekPage } = await import('./WeekPage.tsx');
const { weekOpen } = await import('../model/weekOpen.ts');

const day = '2026-12-31'; // Thursday, the week goes on in another year
const task = (id: string, date: string | null, more?: Partial<Task>): Task => ({
  ...{ id, title: id, date, time: null, dir: 'life', done: false },
  ...more,
});

const open = (path = `/planner?day=${day}`) => {
  changePlanner(() => ({
    ...cleanStart(examplePlanner(day), day),
    tasks: [
      task('Party', day),
      task('Rest', '2027-01-01'),
      task('Letters', null, { week: '2026-12-28' }),
    ],
  }));
  render(
    <MemoryRouter initialEntries={[path]}>
      <Routes>
        <Route path="/planner/:view?" element={<WeekPage />} />
      </Routes>
    </MemoryRouter>,
  );
};
const button = (name: string | RegExp) => screen.getByRole('button', { name });
const chosen = () =>
  document.querySelector('.week > [data-chosen]')?.getAttribute('aria-label');

beforeEach(() => {
  isPhone = true;
  weekOpen.set({ top: false, week: false, whole: false });
});

it('opens any day of the week with one press, in the next year too', () => {
  open();
  expect(screen.getByRole('heading', { level: 1 }).textContent).toBe(
    '28 Dec – 3 Jan',
  );
  const dates = within(screen.getByRole('group', { name: 'Day' }));
  expect(dates.getAllByRole('button')).toHaveLength(7);
  expect(chosen()).toBe('Thursday, 31 December');
  fireEvent.click(dates.getByRole('button', { name: /1 January/ }));
  expect(chosen()).toBe('Friday, 1 January');
});

it('keeps the chosen day when the scale changes', () => {
  open();
  fireEvent.click(button(/^Friday, 1 January/));
  for (const name of ['Hours', 'Month', 'Days'])
    fireEvent.click(screen.getByRole('link', { name }));
  expect(chosen()).toBe('Friday, 1 January');
});

it('folds the parts of the week with their numbers and remembers what is open', () => {
  open();
  const week = button(/^For the week/);
  expect(week.textContent).toContain('1 task');
  expect(button(/^Top three/).textContent).toContain('Not chosen');
  expect(week.getAttribute('aria-expanded')).toBe('false');
  fireEvent.click(week);
  fireEvent.click(button('Show the whole week'));
  expect(weekOpen.get()).toEqual({ top: false, week: true, whole: true });
  // A print has all the days, so they are on the page and only hidden.
  expect(document.querySelectorAll('.week > section')).toHaveLength(8);
});

it('brings the chosen day back into sight when the week opens and folds', () => {
  const scrolled = vi.fn<(this: Element) => void>();
  Element.prototype.scrollIntoView = scrolled;
  open();
  expect(scrolled).not.toHaveBeenCalled();
  fireEvent.click(button('Show the whole week'));
  fireEvent.click(button('Show one day'));
  const days = scrolled.mock.contexts.map((e) => e.getAttribute('aria-label'));
  expect(days).toEqual(['Thursday, 31 December', 'Thursday, 31 December']);
});

it('keeps every planner link and print directly available on a phone', () => {
  open();
  const views = within(
    screen.getByRole('navigation', { name: 'Planner view' }),
  );
  expect(views.getAllByRole('link')).toHaveLength(8);
  for (const name of ['Work', 'Weekly review', 'Templates']) {
    expect(views.getByRole('link', { name }).getAttribute('href')).toContain(
      `?day=${day}`,
    );
  }
  expect(button('Print or PDF')).toBeTruthy();
});

it('keeps them in the head of a wide screen', () => {
  isPhone = false;
  open();
  expect(screen.getByRole('link', { name: 'Weekly review' })).toBeTruthy();
  expect(button('Print or PDF')).toBeTruthy();
  expect(screen.queryByRole('button', { name: 'More of the plan' })).toBeNull();
});
