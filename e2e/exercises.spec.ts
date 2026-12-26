import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const workout = (id: string, date: string, extra: object = {}) => ({
  id: `own-${id}`,
  date,
  name: id,
  done: true,
  items: [{ exercise: 'Dips', sets: [8, 7] }],
  ...extra,
});

interface Stored {
  workouts: { items: { exerciseId: string; exercise: string }[] }[];
  exercises: { id: string; name: string; archived?: boolean }[];
}
const stored = async (page: Page) =>
  JSON.parse((await storedPlan(page)) ?? '{}') as Stored;

async function seed(page: Page, workouts: object[], path = '/gym') {
  await page.goto('/gym');
  await button(page, 'Start now').click();
  await expect.poll(() => storedPlan(page)).toBeTruthy();
  await putPlan(page, JSON.stringify({ ...(await stored(page)), workouts }));
  await page.goto(path);
}

const field = (page: Page) =>
  page.getByRole('combobox', { name: 'New exercise' });
// Not those of the selects on the page
const options = (page: Page) =>
  page.getByRole('listbox', { name: 'Exercises' }).getByRole('option');

test('an exercise is found and added to the workout', async ({ page }) => {
  await seed(page, [workout('Before', '2026-12-20')]);
  await button(page, 'Start now').click();
  const card = region(page, 'New workout');

  // The last ones first. Enter with nothing chosen adds nothing.
  await field(page).click();
  await expect(options(page).first()).toContainText('Dips');
  await expect(options(page).first()).toContainText('Last on 20 December 2026');
  await page.keyboard.press('Enter');
  await expect(card.locator('.exercises > li')).toHaveCount(1);

  await field(page).fill('press');
  await expect(options(page).locator('b')).toHaveText([
    'Bench press',
    'Dumbbell Shoulder Press',
    'Incline Dumbbell Press',
    'Leg Press',
    'Overhead Press',
    'Create “press”',
  ]);
  expect(await noSideScroll(page)).toBe(true);
  // Escape closes the list, the focus and the text stay.
  await page.keyboard.press('Escape');
  await expect(options(page)).toHaveCount(0);
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('press');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await expect(options(page).nth(1)).toHaveAttribute('aria-selected', 'true');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('ArrowDown');
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Leg Press, set 1, reps')).toBeFocused();
  await expect(field(page)).toHaveValue('');

  // Another spelling leads to the row that is there.
  await field(page).fill('LEG   press');
  await expect(options(page)).toHaveCount(1);
  await options(page).click();
  await expect(page.getByLabel('Leg Press, set 1, reps')).toBeFocused();
  await expect(card.locator('.exercises > li')).toHaveCount(2);

  // A new name, and then the same one
  await field(page).fill(' Wrist  curls ');
  await options(page).getByText('Create “Wrist curls”').click();
  await expect(page.getByLabel('Wrist curls, set 1, reps')).toBeFocused();
  await field(page).fill('wrist curls');
  await page.keyboard.press('Enter');
  await expect(card.locator('.exercises > li')).toHaveCount(3);
  await expect
    .poll(async () => (await stored(page)).exercises.map((e) => e.name))
    .toEqual(['Wrist curls']);
  const plan = await stored(page);
  expect(plan.workouts.at(-1)?.items.map((i) => i.exerciseId)).toEqual([
    'dips',
    'leg-press',
    plan.exercises[0]?.id,
  ]);
});

test('Escape in a correction closes the list and not the dialog', async ({
  page,
}) => {
  await seed(page, [workout('Legs', '2026-12-10')]);
  await page.getByRole('link', { name: /^Legs/ }).click();
  await button(page, 'Edit').click();
  const dialog = page.getByRole('dialog');
  await field(page).fill('my own');
  await page.keyboard.press('Escape');
  await expect(options(page)).toHaveCount(0);
  await expect(dialog).toBeVisible();
  await expect(field(page)).toBeFocused();
  await page.keyboard.press('Enter');
  await page.keyboard.press('Enter');
  await expect(dialog.getByLabel('my own, set 1, reps')).toBeFocused();
  // Named again before it is stored, it is still one exercise.
  await field(page).fill('My Own');
  await page.keyboard.press('Enter');
  await expect(dialog.locator('.exercises > li')).toHaveCount(2);

  // Cancel leaves no exercise behind, Save adds it.
  await button(page, 'Cancel').click();
  expect((await stored(page)).exercises ?? []).toEqual([]);
  await button(page, 'Edit').click();
  await field(page).fill('my own');
  await page.keyboard.press('Enter');
  await dialog.getByLabel('my own, set 1, reps').fill('5');
  await button(page, 'Save').click();
  await button(page, 'Mark as done and save').click();
  await expect(dialog).toHaveCount(0);
  await expect
    .poll(async () => (await stored(page)).exercises.map((e) => e.name))
    .toEqual(['my own']);
});

test('the catalogue shows the last results and keeps its place', async ({
  page,
}) => {
  await seed(
    page,
    [
      workout('First', '2026-12-10', {
        items: [{ exercise: 'pullups', sets: [6] }],
      }),
      workout('Second', '2026-12-20', {
        items: [{ exercise: 'Pull-ups', sets: [10, 8] }],
      }),
    ],
    '/gym',
  );
  const tabs = page.getByRole('navigation', { name: 'Gym view' });
  await expect(tabs.getByRole('link')).toHaveText([
    'Journal',
    'Exercises',
    'Templates',
  ]);
  await tabs.getByRole('link', { name: 'Exercises' }).click();
  await expect(heading(page, 'Exercises')).toBeVisible();
  await expect(tabs.locator('[aria-current]')).toHaveText('Exercises');
  await expect(
    page
      .getByRole('navigation', { name: 'Sections' })
      .locator('[aria-current]'),
  ).toHaveText('Gym');

  const list = region(page, 'Catalogue');
  await expect(region(page, 'Exercise')).toHaveCount(0);
  const pictures = list.locator('a img');
  await expect(pictures).toHaveCount(27);
  await expect
    .poll(() =>
      pictures.evaluateAll((images) =>
        images.every(
          (image) =>
            image instanceof HTMLImageElement && image.naturalWidth > 0,
        ),
      ),
    )
    .toBe(true);
  const search = page.getByLabel('Find an exercise');
  await page.getByLabel('Muscle group').selectOption({ label: 'Back' });
  await search.fill('pull-ups');
  await expect(search).toBeFocused();
  await expect(list.getByRole('link')).toHaveCount(1);
  await list.getByRole('link', { name: /^Pull-ups/ }).click();
  const card = region(page, 'Exercise');
  await expect(card).toBeFocused();
  await expect(list).toHaveCount(0);
  const last = card.getByRole('table', { name: 'Results by workout' });
  await expect(last.locator('tbody tr')).toHaveText([
    /20 Dec 2026Second10 reps8 reps.*10 repsNew record/,
    /10 Dec 2026First6 reps.*6 repsStarting point/,
  ]);
  expect(await noSideScroll(page)).toBe(true);

  await last.getByRole('link', { name: /First/ }).click();
  await expect(page).toHaveURL('/gym?workout=own-First');
  await expect(region(page, 'Workout')).toBeFocused();
  await page.goBack();
  await expect(card).toBeFocused();
  await page.goBack();
  await expect(search).toHaveValue('pull-ups');
  await expect(list.getByRole('link')).toHaveCount(1);
  await list.getByRole('link').click();
  await card.getByRole('link', { name: 'All exercises' }).click();
  await expect(search).toHaveValue('pull-ups');
  await expect(page.getByLabel('Muscle group')).toHaveValue('back');

  await page.goto('/gym/exercises?exercise=gone');
  await expect(region(page, 'Exercise not found')).toBeFocused();
});

test('a new name keeps the past, the archive hides an exercise', async ({
  page,
}) => {
  await seed(
    page,
    [
      workout('Back', '2026-12-20', {
        items: [{ exercise: 'Pull-ups', sets: [10] }],
      }),
    ],
    '/gym/exercises?exercise=pull-ups',
  );
  const card = region(page, 'Exercise');
  const dialog = page.getByRole('dialog');
  await button(page, 'Edit').click();
  const name = dialog.getByLabel('Name', { exact: true });
  await name.fill('dips');
  await expect(dialog.getByRole('alert')).toContainText('is there already');
  await expect(button(page, 'Save')).toBeDisabled();
  await name.fill('Chins');
  await button(page, 'Save').click();
  await expect(card.getByRole('heading', { level: 2 })).toHaveText('Chins');
  await expect(card).toContainText('Pull-ups');
  await expect(card).toContainText('20 Dec 2026');

  await card
    .getByRole('table', { name: 'Results by workout' })
    .getByRole('link', { name: /Back/ })
    .click();
  await expect(region(page, 'Workout')).toContainText('Pull-ups');
  await expect(page.getByLabel('Exercise', { exact: true })).toContainText(
    'Chins',
  );
  // The new workout has the name of today and still knows the last time.
  await button(page, 'Start now').click();
  await expect(page.getByLabel('Chins, set 1, reps')).toBeVisible();
  await expect(region(page, 'New workout')).toContainText('Last time 10');

  await page.goto('/gym/exercises?exercise=pull-ups');
  await button(page, 'Archive').click();
  await expect(card).toContainText('Archived');
  await expect(card).toContainText('20 Dec 2026');
  await button(page, 'Undo').click();
  await expect(button(page, 'Archive')).toBeVisible();
  await button(page, 'Archive').click();
  await expect
    .poll(async () => (await stored(page)).exercises)
    .toMatchObject([{ id: 'pull-ups', archived: true }]);
  await page.goto('/gym');
  await field(page).fill('xyzzy');
  await expect(options(page)).toHaveText([/^Create “xyzzy”/]);
  await field(page).fill('pull-ups');
  await expect(options(page)).toHaveText([/^Chins.*Archived/]);

  await page.goto('/gym/exercises?name=chins');
  await expect(region(page, 'Catalogue')).toContainText('Only archived');
  await button(page, 'Show archived: 1').click();
  await page.getByRole('link', { name: /^Chins/ }).click();
  await button(page, 'Bring back').click();
  await expect(button(page, 'Archive')).toBeVisible();
});

test('an exercise is created in the catalogue and deleted again', async ({
  page,
}) => {
  await seed(page, [workout('Legs', '2026-12-10')], '/gym/exercises');
  await page.getByLabel('Find an exercise').fill('Hip thrust');
  await button(page, 'Create “Hip thrust”').click();
  const dialog = page.getByRole('dialog');
  await expect(dialog.getByLabel('Name', { exact: true })).toHaveValue(
    'Hip thrust',
  );
  await dialog.getByLabel('Muscle group').selectOption({ label: 'Legs' });
  await button(page, 'Add').click();
  const card = region(page, 'Exercise');
  await expect(card).toBeFocused();
  await expect(card).toContainText('Hip thrust');
  await expect(card).toContainText('No finished workout has it yet.');

  // The same name again leads to it.
  await button(page, 'New exercise').click();
  await dialog.getByLabel('Name', { exact: true }).fill('PULLUPS');
  await expect(button(page, 'Add')).toBeDisabled();
  await expect(dialog.getByRole('alert')).toContainText('as Pull-ups');
  await button(page, 'Open Pull-ups').click();
  await expect(card).toContainText('Pull-ups');
  await expect(button(page, 'Delete')).toHaveCount(0);
  await page.goBack();
  await expect(card).toContainText('Hip thrust');
  await button(page, 'Delete').click();
  await expect(region(page, 'Exercise not found')).toHaveCount(0);
  await expect(page).toHaveURL(/\/gym\/exercises\?name=Hip/);
  await button(page, 'Undo').click();
  await expect(page.getByRole('link', { name: /^Hip thrust/ })).toBeVisible();
});

test('the search of the planner opens the workout or the card', async ({
  page,
}) => {
  await seed(page, [workout('Legs', '2026-12-10')]);
  const find = async (query: string) => {
    await button(page, 'Search').click();
    await page.getByLabel('What to find').fill(query);
    const found = page.getByRole('group', { name: 'Exercises' });
    await found.getByRole('option').first().click();
  };
  await find('dips');
  await expect(page).toHaveURL('/gym?workout=own-Legs');
  await find('leg press');
  await expect(page).toHaveURL('/gym/exercises?exercise=leg-press');
  await expect(region(page, 'Exercise')).toBeFocused();
});
