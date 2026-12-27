// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, expect, it } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
  unbilledAmount,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import InvoicesView from './InvoicesView.tsx';

const today = planDay(Date.now());

beforeAll(() => {
  // What jsdom may not have
  if (!('showModal' in HTMLDialogElement.prototype))
    Object.assign(HTMLDialogElement.prototype, {
      showModal(this: HTMLDialogElement) {
        this.setAttribute('open', '');
      },
      close(this: HTMLDialogElement) {
        this.removeAttribute('open');
      },
    });
});

it('shows what an invoice has in it before it is created', () => {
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
  press('Create the invoice');
  const after = currentPlanner();
  expect(after.invoices).toHaveLength(before.invoices.length + 1);
  expect(unbilledAmount(after, project.id)).toBe(0);
  expect(router.state.location.pathname).toContain(after.invoices.at(-1)?.id);
});
