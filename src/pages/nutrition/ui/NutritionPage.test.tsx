// @vitest-environment jsdom
// The whole way through the page. Without IndexedDB, as here, the plan stays in
// localStorage.
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeAll, beforeEach, expect, it } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
} from '@/entities/planner/index.ts';
import { addDays, fullDate, planDay } from '@/shared/lib/index.ts';
import { Toast } from '@/shared/ui/index.ts';
import NutritionPage from './NutritionPage.tsx';

const today = planDay(Date.now());
const yesterday = addDays(today, -1);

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
  if (!('scrollIntoView' in Element.prototype))
    Object.assign(Element.prototype, { scrollIntoView: () => {} });
});
beforeEach(() =>
  changePlanner(() => ({ ...examplePlanner(today), example: false })),
);

function open(search = '') {
  const router = createMemoryRouter(
    [{ path: '/lifestyle/nutrition', element: <NutritionPage /> }],
    { initialEntries: [`/lifestyle/nutrition${search}`] },
  );
  render(
    <>
      <RouterProvider router={router} />
      <Toast />
    </>,
  );
  return router;
}
const press = (name: string | RegExp) =>
  fireEvent.click(screen.getByRole('button', { name }));
const type = (label: string, value: string) =>
  fireEvent.change(screen.getByLabelText(label), { target: { value } });
const total = () =>
  screen.getByRole('region', { name: 'Total of the day' }).textContent;
const journal = () =>
  within(screen.getByRole('region', { name: 'Journal' })).queryAllByRole(
    'listitem',
  );

function addNew(name: string, grams: string) {
  press('Add food');
  type('Find a product', name);
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
  type('Calories, kcal', '200');
  type('Protein, g', '10');
  type('Fat, g', '8');
  type('Carbs, g', '22');
  press('Save product');
  type('Mass, g', grams);
  press('Add');
}

it('takes a new product to the total of the day', () => {
  open();
  expect(total()).toContain('No entries');
  press('Add food');
  type('Find a product', 'Bar');
  press('Create “Bar”');
  const save = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Save product',
  });
  type('Calories, kcal', '200');
  type('Protein, g', '10');
  type('Fat, g', '0');
  expect(save.disabled).toBe(true); // an empty field is not a zero
  type('Carbs, g', '-1');
  expect(save.disabled).toBe(true);
  type('Carbs, g', '22');
  expect(save.disabled).toBe(false);
  type('Fat, g', '8');
  fireEvent.click(save);

  type('Mass, g', '0');
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Add' }).disabled,
  ).toBe(true);
  type('Mass, g', '150');
  expect(screen.getByRole('dialog').textContent).toContain(
    '300 kcal, protein 15 g, fat 12 g, carbs 33 g',
  );
  press('Add');
  expect(screen.queryByRole('dialog')).toBeNull();
  expect(total()).toContain('300 kcal');
  expect(journal()).toHaveLength(1);
});

it('writes to the day in the address, and keeps it', () => {
  const router = open(`?day=${yesterday}`);
  addNew('Bar', '150');
  expect(currentPlanner().foodLogs).toMatchObject([
    { day: yesterday, grams: 150, name: 'Bar' },
  ]);
  press('Next day');
  expect(router.state.location.search).toBe('');
  expect(total()).toContain('No entries');
  press('Previous day');
  expect(router.state.location.search).toBe(`?day=${yesterday}`);
  expect(total()).toContain('300 kcal');
});

it('shows today in place of a day ahead', () => {
  open(`?day=${addDays(today, 3)}`);
  expect(screen.getByRole('heading', { name: 'Today' })).toBeTruthy();
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Next day' })
      .disabled,
  ).toBe(true);
});

it('corrects a portion, removes it and takes that back', () => {
  open();
  addNew('Bar', '150');
  press('Edit Bar, 150 g');
  type('Mass, g', '50');
  press('Save');
  expect(total()).toContain('100 kcal');

  press('Edit Bar, 50 g');
  press('Delete');
  expect(total()).toContain('No entries');
  expect(document.activeElement?.textContent).toBe('Add food');
  press('Undo');
  expect(total()).toContain('100 kcal');
});

it('a changed label and the archive leave the past as it was', () => {
  open(`?day=${yesterday}`);
  addNew('Bar', '150');
  press('Edit the product Bar');
  type('Calories, kcal', '400');
  press('Save');
  expect(total()).toContain('300 kcal');
  press('Edit the product Bar');
  press('Archive');
  expect(total()).toContain('300 kcal');

  press('Add food');
  expect(screen.queryAllByRole('option')).toHaveLength(0);
  expect(screen.getByRole('dialog').textContent).toContain(
    `For ${fullDate(yesterday)}`,
  );
});

it('goes back to the list with what was typed', () => {
  open();
  addNew('Bar', '150');
  press('Add food');
  type('Find a product', 'ba');
  fireEvent.click(screen.getByRole('option'));
  press('Back to products');
  expect(screen.getByRole<HTMLInputElement>('combobox').value).toBe('ba');
  expect(document.activeElement).toBe(screen.getByRole('combobox'));
  // Enter takes the recent one, and the same food may be eaten twice.
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
  type('Mass, g', '150');
  press('Add');
  expect(journal()).toHaveLength(2);
  expect(total()).toContain('600 kcal');
});
