// @vitest-environment jsdom
import { act, fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
  unbilledAmount,
  unbilledOf,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import InvoicesView from './InvoicesView.tsx';

const today = planDay(Date.now());

it('shows what an invoice has in it before it is created', async () => {
  changePlanner(() => examplePlanner(today));
  const before = currentPlanner();
  const project = before.projects.find(
    ({ id }) => unbilledAmount(before, id) > 0,
  );
  if (!project) throw new Error('The example has nothing to bill');
  const router = createMemoryRouter([{ path: '*', element: <InvoicesView /> }]);
  render(<RouterProvider router={router} />);
  const press = (name: string | RegExp) =>
    fireEvent.click(screen.getByRole('button', { name }));

  press(/^Invoice for/);
  expect(screen.getByRole('dialog').textContent).toContain('Total');
  press('Cancel');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(currentPlanner()).toEqual(before);

  press(/^Invoice for/);
  const fold = screen.getByText(/^Choose the time/).closest('details');
  if (!fold) throw new Error('No details');
  fold.open = true;
  fireEvent(fold, new Event('toggle'));
  const boxes = screen.getAllByRole<HTMLInputElement>('checkbox');
  const [first] = boxes;
  if (!first) throw new Error('There is no time to choose from');
  fireEvent.click(first);
  press('Create the invoice');
  await act(async () => {
    await new Promise((resolve) => setTimeout(resolve, 20));
  });
  const after = currentPlanner();
  expect(after.invoices).toHaveLength(before.invoices.length + 1);
  expect(unbilledOf(after, project.id)).toHaveLength(1);
  expect(router.state.location.pathname).toContain(after.invoices.at(-1)?.id);
});
