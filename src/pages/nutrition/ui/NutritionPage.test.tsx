// @vitest-environment jsdom
// The whole way through the page. Without IndexedDB, as here, the plan stays in
// localStorage.
import { fireEvent, render, screen, within } from '@testing-library/react';
import { createMemoryRouter, RouterProvider } from 'react-router';
import { beforeEach, expect, it } from 'vitest';
import {
  changePlanner,
  currentPlanner,
  examplePlanner,
} from '@/entities/planner/index.ts';
import { addDays, fullDate, mondayOf, planDay } from '@/shared/lib/index.ts';
import { Toast } from '@/shared/ui/index.ts';
import NutritionPage from './NutritionPage.tsx';

const today = planDay(Date.now());
const yesterday = addDays(today, -1);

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
  screen
    .getByRole('region', { name: 'Journal' })
    .querySelectorAll<HTMLElement>('.food-rows > li');

function addNew(name: string, grams: string) {
  press('Add food');
  type('Find food', name);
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
  type('Find food', 'Bar');
  press('Create the product “Bar”');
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
  press('Products');
  press('Edit the product Bar');
  type('Calories, kcal', '400');
  press('Save');
  expect(total()).toContain('300 kcal');
  press('Edit the product Bar');
  press('Archive');
  expect(total()).toContain('300 kcal');
  expect(document.activeElement?.textContent).toBe('Archive, 1 product');

  press('Meals'); // the products have an Add food of their own
  press('Add food');
  type('Find food', 'Bar');
  expect(screen.queryAllByRole('option')).toHaveLength(0);
  expect(screen.getByRole('dialog').textContent).toContain(
    `For ${fullDate(yesterday)}`,
  );
});

it('goes back to the list with what was typed', () => {
  open();
  addNew('Bar', '150');
  press('Add food');
  type('Find food', 'ba');
  fireEvent.click(screen.getByRole('option'));
  press('Back to the list');
  expect(screen.getByRole<HTMLInputElement>('combobox').value).toBe('ba');
  expect(document.activeElement).toBe(screen.getByRole('combobox'));
  // Enter takes the recent one, and the same food may be eaten twice.
  fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
  type('Mass, g', '150');
  press('Add');
  expect(journal()).toHaveLength(2);
  expect(total()).toContain('600 kcal');
});

/* Meals */

const PER_100 = { protein: 10, fat: 8, carbs: 22 };
// Oats 300 and milk 50 kcal per 100 g, the breakfast 800 kcal in four servings
function withBreakfast() {
  changePlanner((planner) => ({
    ...planner,
    ingredients: [
      { id: 'oats', name: 'Oats', per100: { ...PER_100, kcal: 300 } },
      { id: 'milk', name: 'Milk', per100: { ...PER_100, kcal: 50 } },
    ],
    meals: [
      {
        ...{ id: 'm', name: 'Breakfast', servings: 4 },
        items: [
          { ingredientId: 'oats', grams: 200 },
          { ingredientId: 'milk', grams: 400 },
        ],
      },
    ],
  }));
}
function addBreakfast(servings: string) {
  press('Add food');
  fireEvent.click(screen.getByRole('option', { name: /^Breakfast/ }));
  type('Servings', servings);
  press('Add');
}
const dialog = () => screen.getByRole('dialog').textContent;

it('makes a meal on the way and adds half a serving', () => {
  withBreakfast();
  open();
  press('Add food');
  type('Find food', 'Porridge');
  press('Create the meal “Porridge”');
  const choose = (name: string, grams: string) => {
    press('Add a product');
    type('Find a product', name);
    fireEvent.keyDown(screen.getByRole('combobox'), { key: 'Enter' });
    const field = screen.getByLabelText(`${name}, g`);
    expect(document.activeElement).toBe(field);
    fireEvent.change(field, { target: { value: grams } });
  };
  choose('Oats', '100');
  type('Servings in the whole recipe', '2');
  choose('Milk', '200');
  expect(dialog()).toContain('Whole recipe: 400 kcal');
  expect(dialog()).toContain('One serving: 200 kcal');
  press('Save meal');
  type('Servings', '0.5');
  expect(dialog()).toContain('Oats 25 g, Milk 50 g');
  press('Add');
  expect(total()).toContain('100 kcal');
  expect(currentPlanner().meals).toHaveLength(2);
});

it('changes one entry and leaves the recipe and the other entry', () => {
  withBreakfast();
  open();
  addBreakfast('1');
  addBreakfast('2');
  expect(total()).toContain('600 kcal');
  press('Edit this entry: Breakfast, 1 serving');
  press('Take out Milk');
  type('Oats, g', '20');
  press('Save');
  expect(total()).toContain('460 kcal');
  expect(currentPlanner().meals[0]?.items).toHaveLength(2);

  const [row] = journal();
  if (!row) throw new Error('No entry');
  fireEvent.click(within(row).getByRole('button', { name: 'Edit recipe' }));
  type('Servings in the whole recipe', '8');
  press('Save');
  expect(total()).toContain('460 kcal');
});

it('repeats an earlier meal today as it was eaten', () => {
  withBreakfast();
  open(`?day=${yesterday}`);
  addBreakfast('0.5');
  changePlanner((p) => ({ ...p, meals: [] }));
  press('Repeat today: Breakfast, 0.5 servings');
  const logs = currentPlanner().foodLogs;
  expect(logs.map(({ day }) => day)).toEqual([yesterday, today]);
  expect(new Set(logs.map(({ id }) => id)).size).toBe(2);
  press('Next day');
  expect(total()).toContain('100 kcal');
  expect(screen.queryByRole('button', { name: /^Repeat today/ })).toBeNull();
});

it('warns about an archived product in a recipe', () => {
  withBreakfast();
  open();
  press('Products');
  press('Edit the product Milk');
  press('Archive');
  press('Meals'); // the products have an Add food of their own
  press('Add food');
  fireEvent.click(screen.getByRole('option', { name: /^Breakfast/ }));
  expect(dialog()).toContain('In the archive: “Milk”.');
  press('Add');
  expect(total()).toContain('200 kcal');
});

it('shows a target only from its day on', () => {
  withBreakfast();
  open(`?day=${yesterday}`);
  addBreakfast('1');
  press('Next day');
  addBreakfast('1');
  press('Set targets');
  type('Calories, kcal', '2000');
  type('Fat, g', '0');
  press('Save');
  expect(total()).toContain('200 of 2000 kcal');
  expect(total()).toContain('of 0 g');
  press('Previous day');
  expect(total()).toContain('200 kcal');
  expect(total()).not.toContain('of 2000');
});

it('sums the week over the days with entries and opens a day', () => {
  withBreakfast();
  const monday = addDays(mondayOf(today), -7);
  open(`?day=${monday}`);
  addBreakfast('2');
  press('Next day');
  addBreakfast('3');
  const week = screen.getByRole('region', { name: 'Week' });
  expect(week.textContent).toContain('1000 kcal');
  expect(week.textContent).toContain('2 days logged · 500 kcal daily average');
  press(`${fullDate(addDays(monday, 2))}: No entries`);
  expect(total()).toContain('No entries');
  press(`${fullDate(monday)}: 400 kcal`);
  expect(total()).toContain('400 kcal');
  expect(document.activeElement?.textContent).toBe('Journal');
  press('Next week');
  expect(week.textContent).toContain('after your first entry');
});

it('finds products and meals in one list', () => {
  withBreakfast();
  open();
  press('Add food');
  const names = () =>
    screen.getAllByRole('option').map((o) => o.querySelector('b')?.textContent);
  expect(names()).toEqual(
    expect.arrayContaining(['Breakfast', 'Milk', 'Oats', 'творог', 'панкейки']),
  );
  type('Find food', 'oat');
  expect(names()).toEqual(['Oats']);
  press('Clear search');
  expect(document.activeElement).toBe(screen.getByLabelText('Find food'));
  expect(names()).toContain('Milk');
  expect(screen.queryByRole('option', { selected: true })).toBeNull();
  // The name is free for a meal, but not for a product.
  type('Find food', 'Oats');
  expect(screen.getByRole('button', { name: 'New product' })).toBeTruthy();
  press('Create the meal “Oats”');
  expect(screen.getByLabelText<HTMLInputElement>('Name').value).toBe('Oats');
});

it('tells a recipe from a product of the same name', () => {
  withBreakfast();
  changePlanner((plan) => ({
    ...plan,
    meals: plan.meals.map((meal) => ({ ...meal, name: 'Oats' })),
  }));
  open();
  press('Add food');
  type('Find food', 'Oats');
  const options = screen.getAllByRole('option').map((o) => o.textContent);
  expect(options).toEqual([
    expect.stringMatching(
      /^Oats Recipe \d+ kcal per serving Oats 50 g, Milk 100 g$/,
    ),
    expect.stringMatching(/^Oats Product \d+ kcal per 100 g$/),
  ]);
  fireEvent.click(screen.getByRole('option', { name: /Product/ }));
  expect(screen.getByLabelText('Mass, g')).toBeTruthy();
  press('Back to the list');
  expect(screen.getByLabelText<HTMLInputElement>('Find food').value).toBe(
    'Oats',
  );
  // The product is still the chosen one, though the recipe is above it.
  expect(screen.getByRole('option', { selected: true }).textContent).toMatch(
    /^Oats Product/,
  );
  fireEvent.click(screen.getByRole('option', { name: /Recipe/ }));
  expect(screen.getByLabelText('Servings')).toBeTruthy();
  // The nutrients are said once, under the field.
  expect(dialog()).toMatch(/One serving of 4: \d+ kcal/);
  expect(dialog().match(/protein/g)).toHaveLength(1);
});

it('knows when food of today was eaten, and lets it be corrected', () => {
  withBreakfast();
  open(`?day=${yesterday}`);
  addBreakfast('1');
  press('Next day');
  addBreakfast('1');
  const times = () => currentPlanner().foodLogs.map(({ time }) => time);
  expect(times()).toEqual([undefined, expect.stringMatching(/^\d\d:\d\d$/)]);
  press('Edit this entry: Breakfast, 1 serving');
  type('Time, if you know it', '07:05');
  press('Save');
  expect(times()[1]).toBe('07:05');
  expect(journal()[0]?.textContent).toContain('1 serving · 07:05');
});

it('says what is left for today only', () => {
  withBreakfast();
  open(`?day=${yesterday}`);
  addBreakfast('1');
  press('Set targets');
  type('Calories, kcal', '2000');
  type('Fat, g', '1');
  press('Save');
  expect(total()).not.toContain('Left');
  press('Next day');
  addBreakfast('2');
  expect(total()).toContain('Left for today: 1600 kcal');
  expect(total()).not.toContain('fat -');
});

it('works the targets out from the body and stores only them', () => {
  changePlanner((p) => ({ ...p, weights: { [yesterday]: 80 } }));
  open();
  press('Set targets');
  const fold = screen
    .getByText('Work them out from the body')
    .closest('details');
  if (!fold) throw new Error('No details');
  fold.open = true;
  fireEvent(fold, new Event('toggle'));
  const fill = screen.getByRole<HTMLButtonElement>('button', {
    name: 'Fill in the targets',
  });
  expect(fill.disabled).toBe(true);
  type('Sex, for the formula', 'male');
  type('Age', '30');
  type('Height, cm', '180');
  fireEvent.click(fill);
  const field = screen.getByLabelText<HTMLInputElement>('Calories, kcal');
  expect(field.value).toBe('2759');
  expect(document.activeElement).toBe(field);
  type('Calories, kcal', '2500');
  press('Save');
  expect(currentPlanner().foodTargets).toEqual({
    [today]: { kcal: 2500, protein: 192, fat: 64, carbs: 354 },
  });
});

/* The catalogue and the journal */

it('adds base food from the catalogue only after its amount is said', () => {
  open();
  press('Products');
  press(/^Show all/); // the order of the names depends on the language of the machine
  press('Add the product творог');
  expect(currentPlanner().foodLogs).toEqual([]);
  expect(
    screen.getByRole<HTMLButtonElement>('button', { name: 'Add' }).disabled,
  ).toBe(true);
  type('Mass, g', '100');
  press('Add');
  expect(currentPlanner().foodLogs).toMatchObject([
    { kind: 'ingredient', ingredientId: 'cottage-cheese', grams: 100 },
  ]);
  // Nothing of the base is copied into the plan.
  expect(currentPlanner()).toMatchObject({ ingredients: [], meals: [] });
});

it('rounds the sum of the day, not the entries', () => {
  const yogurt = { kcal: 73, protein: 10, fat: 2, carbs: 3.8 };
  const banana = { kcal: 89, protein: 1.1, fat: 0.3, carbs: 22.8 };
  const part = (id: string, name: string, per100: typeof yogurt) => ({
    ...{ ingredientId: id, name, per100 },
  });
  const [y, b] = [
    part('y', 'Greek yogurt', yogurt),
    part('b', 'Banana', banana),
  ];
  changePlanner((p) => ({
    ...p,
    foodLogs: [
      { id: '1', kind: 'ingredient', day: today, grams: 200, ...y },
      { id: '2', kind: 'ingredient', day: today, grams: 120, ...b },
      {
        ...{ id: '3', kind: 'meal', day: today, servings: 1 },
        name: 'Banana yogurt bowl',
        parts: [
          { ...y, grams: 150 },
          { ...b, grams: 100 },
        ],
      },
    ],
  }));
  open();
  expect(total()).toContain('451 kcal');
  expect(total()).toContain('3 entries');
  expect(screen.queryByText('Protein 20 g')).toBeNull();
  const [, , bowl] = journal();
  const inside = bowl?.querySelector('details');
  if (inside) inside.open = true;
  press('Show macros');
  expect(screen.getByText('Protein 20 g')).toBeTruthy();
  expect(inside?.isConnected && inside.open).toBe(true);
  expect(journal()).toHaveLength(3);
});

it('keeps the chosen number while the week is a table', () => {
  withBreakfast();
  open();
  addBreakfast('1');
  press('Protein');
  press('Show as a table');
  expect(screen.getByRole('table').textContent).toContain('200');
  expect(screen.queryByRole('button', { name: 'Protein' })).toBeNull();
  press('Show chart');
  expect(
    screen.getByRole('button', { name: 'Protein', pressed: true }),
  ).toBeTruthy();
});

/* On paper */

const sheet = () =>
  document.querySelector<HTMLElement>('.food-sheet')?.textContent ?? '';

it('prints the day with what a meal was made of', () => {
  withBreakfast();
  open();
  addBreakfast('2');
  expect(screen.getByRole('button', { name: 'Print or PDF' })).toBeTruthy();
  expect(sheet()).toContain(fullDate(today));
  expect(sheet()).toContain('2 servings');
  expect(sheet()).toContain('Oats100 g300');
  expect(sheet()).toContain('Total400');
  // The week would be the same numbers again.
  expect(sheet()).not.toContain('logged');
});

it('prints the week next to its targets once it has another day', () => {
  withBreakfast();
  const monday = addDays(mondayOf(today), -7);
  open(`?day=${monday}`);
  addBreakfast('2');
  press('Set targets');
  type('Calories, kcal', '2000');
  press('Save');
  press('Next day');
  addBreakfast('3');
  expect(sheet()).toContain('600 of 2000 kcal');
  expect(sheet()).toContain('2 days logged · the line is the calorie target');
  expect(sheet()).toContain('Daily average500');
  press('Next day');
  expect(sheet()).toContain('Nothing logged for this day.');
  expect(sheet()).toContain('Daily average500');
});
