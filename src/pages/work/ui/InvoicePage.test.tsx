// @vitest-environment jsdom
import { fireEvent, render, screen } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { expect, it } from 'vitest';
import {
  changePlanner,
  createInvoice,
  currentPlanner,
  examplePlanner,
  unbilledOf,
} from '@/entities/planner/index.ts';
import { planDay } from '@/shared/lib/index.ts';
import InvoicePage from './InvoicePage.tsx';

const today = planDay(Date.now());
const press = (name: string) =>
  fireEvent.click(screen.getByRole('button', { name }));
const open = (id: string) => {
  const router = createMemoryRouter([
    { path: '*', element: <InvoicePage id={id} /> },
  ]);
  render(<RouterProvider router={router} />);
};

it('asks what becomes of the time of a deleted line', () => {
  const example = examplePlanner(today);
  changePlanner(() => createInvoice(example, 'new', today, 'p1'));
  open('new');
  press('Delete line 1');
  press('Cancel');
  expect(unbilledOf(currentPlanner(), 'p1')).toEqual([]);
  press('Delete line 1');
  press('Bill it again later');
  expect(currentPlanner().invoices.at(-1)?.lines).toHaveLength(1);
  expect(unbilledOf(currentPlanner(), 'p1')).toHaveLength(2);
});

it('says that a number is taken', () => {
  changePlanner(() => createInvoice(examplePlanner(today), 'new', today, 'p1'));
  open('new');
  expect(screen.queryByRole('alert')).toBeNull();
  fireEvent.change(screen.getByLabelText('Number'), {
    target: { value: currentPlanner().invoices[0]?.number },
  });
  expect(screen.getByRole('alert').textContent).toContain('already');
});
