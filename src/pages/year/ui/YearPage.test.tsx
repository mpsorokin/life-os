// @vitest-environment jsdom
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import { changePlanner, examplePlanner } from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import YearPage from './YearPage.tsx';

const today = planDay(Date.now());
beforeEach(() =>
  changePlanner(() => ({
    ...examplePlanner(today),
    marks: {},
    workouts: [],
    habits: [
      {
        ...{ id: 'w', name: 'Weigh in', color: '#000' },
        rules: [
          {
            ...{ from: '2024-01-01', days: [], perWeek: 1, target: 1 },
            ...{ unit: null, source: 'weight' as const },
          },
        ],
        breaks: [{ kind: 'archive' as const, from: '2025-06-01', to: null }],
      },
    ],
    weights: { '2024-12-31': 80, '2025-01-01': 80 },
  })),
);

it('keeps the habit of the address in another year', () => {
  const router = createMemoryRouter(
    [{ path: '/planner/year', element: <YearPage /> }],
    { initialEntries: ['/planner/year?day=2025-01-01&habit=w'] },
  );
  render(<RouterProvider router={router} />);
  const chip = () =>
    screen.getByRole('button', { name: 'Weigh in (archived)' });
  expect(chip().getAttribute('aria-pressed')).toBe('true');
  fireEvent.click(screen.getByRole('button', { name: '2024' }));
  expect(router.state.location.search).toBe('?day=2024-01-01&habit=w');
  expect(chip().getAttribute('aria-pressed')).toBe('true');
  // All habits: the archived one is no longer offered
  fireEvent.click(
    within(screen.getByRole('group', { name: 'What to show' })).getAllByRole(
      'button',
    )[0] ?? chip(),
  );
  expect(router.state.location.search).toBe('?day=2024-01-01');
  expect(screen.queryByRole('button', { name: /Weigh in/ })).toBeNull();
});
