// @vitest-environment jsdom
import { readFileSync } from 'node:fs';
import { fireEvent, render, screen, within } from '@testing-library/react';
import { MemoryRouter } from 'react-router';
import { afterEach, expect, it, vi } from 'vitest';
import { examplePlanner, isCourse } from '@/entities/planner/index.ts';
import { catalog } from '@/entities/reading/index.ts';
import GoalSkills from './GoalSkills.tsx';

const docs = catalog(readFileSync('public/library/manifest.json', 'utf8'));
const asyncLesson = 'python-ai-03-async-intermediate';

afterEach(() => {
  vi.unstubAllGlobals();
});

async function showSkills(missing?: string) {
  const planner = examplePlanner('2027-01-20');
  const goal = planner.goals.find(({ id }) => isCourse(id));
  if (!goal) throw new Error('Missing course');
  const ids = ['python-ai-module-1', 'python-core-001', asyncLesson];
  const entries = docs.filter(({ id }) => ids.includes(id) && id !== missing);
  const fetchDocs = vi.fn(() => Promise.resolve(Response.json(entries)));
  vi.stubGlobal('fetch', fetchDocs);
  render(
    <MemoryRouter>
      <GoalSkills planner={planner} goal={goal} />
    </MemoryRouter>,
  );
  const moduleLink = await screen.findByRole('link', {
    name: 'Read: Python and FastAPI',
  });
  expect(moduleLink.getAttribute('href')).toBe('/reading/python-ai-module-1');
  expect(fetchDocs).toHaveBeenCalledTimes(1);
  const summary = screen.getByText('Python and FastAPI', {
    selector: 'summary b',
  });
  const details = summary.closest('details');
  if (!details) throw new Error('Missing skill');
  if (!details.open) fireEvent.click(summary);
  return within(details);
}

it('opens a specific lesson and keeps missing readings disabled, including Python Core', async () => {
  const skill = await showSkills();
  const link = skill.getByRole('link', { name: 'Read: 03. Async Python' });
  expect(link.getAttribute('href')).toBe('/reading/' + asyncLesson);
  expect(
    skill.getByRole<HTMLButtonElement>('button', {
      name: 'Read: 01. Python Core',
    }).disabled,
  ).toBe(true);
  expect(skill.getAllByRole('button', { name: /^Read:/ })).toHaveLength(4);
});

it('disables a mapped lesson when it is absent from the reader catalog', async () => {
  const skill = await showSkills(asyncLesson);
  expect(
    skill.getByRole<HTMLButtonElement>('button', {
      name: 'Read: 03. Async Python',
    }).disabled,
  ).toBe(true);
  expect(skill.queryByRole('link', { name: /^Read:/ })).toBeNull();
});
