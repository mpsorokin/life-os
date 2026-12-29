// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, it, vi } from 'vitest';
import {
  changePlanner,
  examplePlanner,
  saveTask,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import SearchDialog from './SearchDialog.tsx';

const today = planDay(Date.now());
const doc = (id: string, title: string, language: string, tags: string[]) => ({
  ...{ id, title, language, tags, description: `About ${id}` },
  ...{ category: 'stories', level: 'B1', words: 100, minutes: 8 },
  ...{ createdAt: '2026-12-25', updatedAt: '2026-12-25' },
  path: `general/${id}.md`,
});

beforeEach(() => {
  Element.prototype.scrollIntoView = () => {};
  const docs = [
    doc('python', 'Python Core: objects', 'en', ['backend']),
    doc('rain', 'La pluie', 'fr', ['weather']),
  ];
  vi.stubGlobal('fetch', () => Promise.resolve(Response.json(docs)));
  changePlanner(() => ({ ...examplePlanner(today), example: false }));
});

function open(address: string) {
  const router = createMemoryRouter(
    [{ path: '*', element: <SearchDialog onClose={() => {}} /> }],
    { initialEntries: [address] },
  );
  render(<RouterProvider router={router} />);
  return router;
}
const field = () => screen.getByLabelText('What to find');
const type = (value: string) =>
  fireEvent.change(field(), { target: { value } });
const enter = () => fireEvent.keyDown(field(), { key: 'Enter' });
const address = ({ state }: ReturnType<typeof open>) =>
  state.location.pathname + state.location.search;

it('finds a text by its title and tag, and keeps the shelf for the way back', async () => {
  const router = open('/reading?language=fr&shelf=s1');
  type('core python');
  const found = await screen.findByRole('option', { name: /^Python Core/ });
  expect(found.textContent).toContain('In all documents');
  type('weather');
  expect((await screen.findByRole('option')).textContent).not.toContain(
    'In all documents',
  );
  type('Python');
  enter();
  expect(address(router)).toBe('/reading/python?language=fr&shelf=s1');
});

it('offers the library before a new task, but only in Reading', () => {
  const router = open('/reading?language=fr&view=grid');
  type('About rain');
  const names = screen
    .getAllByRole('button')
    .map(({ textContent }) => textContent)
    .filter(Boolean);
  expect(names).toEqual([
    'Search the library for “About rain”',
    'Create the task “About rain”',
  ]);
  enter();
  expect(address(router)).toBe('/reading?view=grid&q=About+rain');
});

it('finds a page inside a section next to a task of the same name', () => {
  changePlanner((plan) =>
    saveTask(plan, {
      ...{ id: 'n', title: 'Nutrition', dir: 'life', done: false },
      ...{ date: today, time: '' },
    }),
  );
  const router = open('/');
  type('Nutrition');
  const inGroup = (name: string) =>
    within(screen.getByRole('group', { name })).getByRole('option');
  expect(inGroup('Tasks').textContent).toContain('Nutrition');
  expect(inGroup('Pages').textContent).toContain('Lifestyle → Nutrition');
  expect(screen.queryByText(/^Search the library/)).toBeNull();
  fireEvent.click(inGroup('Pages'));
  expect(address(router)).toBe('/lifestyle/nutrition');
});
