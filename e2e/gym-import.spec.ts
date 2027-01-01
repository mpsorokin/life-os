import {
  button,
  expect,
  fillUp,
  noSideScroll,
  NOW,
  openSettings,
  region,
  rows,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

// Made-up files in the form of the old tracker
type Sets = [reps: number, weight: number][];
const day = (date: string, exercises: Record<string, Sets>) => ({
  date,
  exercises: Object.entries(exercises).map(([name, sets]) => ({
    name,
    sets: sets.map(([reps, weight]) => ({ reps, weight })),
  })),
});
const LEGS = day('2025-03-07', { Squats: [[10, 62.5]] });
const FILES: Record<string, unknown> = {
  'pt1.json': [
    day('2025-03-03', {
      'Bench press': [
        [8, 42.5],
        [6, 45],
      ],
      abs: [],
      'Pull-ups': [[10, 57]],
    }),
    LEGS,
  ],
  'pt2.json': [
    LEGS, // the same one again
    day('2025-03-10', { Hummer: [[12, 10]] }),
    day('2025-03-10', { 'Leg Press': [[12, 90]] }),
  ],
  'weight.json': [
    { date: '2025-03-03', weight: 80.4 },
    { date: '2025-03-04', weight: 80.1 },
  ],
};

interface Stored {
  workouts: { id: string; date: string; items: { sets: object[] }[] }[];
  weights: Record<string, number>;
  imports: { id: string }[];
}
const stored = async (page: Page) =>
  JSON.parse((await storedPlan(page)) ?? '{}') as Stored;

const dialog = (page: Page) =>
  page.getByRole('dialog', { name: 'Import Gym history' });
const agree = (page: Page) =>
  page.getByLabel('All weights in these files are in kilograms');

async function choose(page: Page, files: Record<string, unknown> = FILES) {
  await page.getByLabel('Gym files').setInputFiles(
    Object.entries(files).map(([name, rows]) => ({
      name,
      mimeType: 'application/json',
      buffer: Buffer.from(
        typeof rows === 'string' ? rows : JSON.stringify(rows),
      ),
    })),
  );
  await expect(dialog(page)).toBeVisible();
}

// A planner of one's own, with a weight on a day of the files
async function start(page: Page) {
  await page.goto('/');
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
  await page.goto('/lifestyle/weight');
  await expect.poll(() => storedPlan(page)).toBeTruthy();
}
const openData = (page: Page) => openSettings(page, 'Data and backup');

test('the example goes first, and only if the user says so', async ({
  page,
}) => {
  await page.goto('/');
  await openData(page);
  await expect(button(page, 'Import Gym history')).toHaveCount(0);
  expect(await storedPlan(page)).toBeUndefined();
  await button(page, 'Go on without the example').click();
  await expect(button(page, 'Import Gym history')).toBeVisible();
});

test('files are checked, added once and taken back', async ({ page }) => {
  await start(page);
  await openData(page);
  const before = await storedPlan(page);

  await choose(page, { ...FILES, 'cut.json': '[{"date":"2025-0' });
  const add = dialog(page).getByRole('button', { name: /^Import/ });
  await expect(dialog(page).getByRole('alert')).toContainText('1 file cannot');
  await agree(page).check();
  await expect(add).toBeDisabled();
  await button(page, 'Leave out cut.json').click();
  await expect(add).toHaveText('Import 4 workouts, 2 weights');
  await expect(add).toBeEnabled();
  await expect(dialog(page).getByRole('row', { name: /^Workouts/ })).toHaveText(
    'Workouts410',
  );
  await expect(dialog(page)).toContainText(
    'pt1.json: Entry 1 (2025-03-03), exercise 2 (abs)',
  );
  await expect(page.getByLabel('Pull-ups, the weights are')).toHaveValue(
    'unclear',
  );
  await expect(page.getByLabel('Bench press, the weights are')).toHaveValue(
    'clear',
  );
  expect(await noSideScroll(page)).toBe(true);
  expect(
    await dialog(page).evaluate((box) => box.scrollWidth <= box.clientWidth),
  ).toBe(true);

  // Cancel leaves the plan as it was, to a letter.
  await button(page, 'Cancel').click();
  await expect(dialog(page)).toHaveCount(0);
  expect(await storedPlan(page)).toBe(before);

  await choose(page);
  await agree(page).check();
  await add.click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(page.getByText('Imported: 4 workouts, 2 weights')).toBeVisible();
  const plan = await stored(page);
  expect(plan.workouts.map(({ date }) => date)).toEqual([
    '2025-03-03',
    '2025-03-07',
    '2025-03-10',
    '2025-03-10',
  ]);
  expect(plan.weights).toEqual({ '2025-03-03': 80.4, '2025-03-04': 80.1 });
  // One event, and nothing was done today.
  await expect
    .poll(async () =>
      ((await rows(page, 'history')) as { events: { kind: string }[] }[])
        .flatMap(({ events }) => events)
        .map(({ kind }) => kind),
    )
    .toEqual(['import']);

  // The same files in another order bring nothing.
  await page.reload();
  await openData(page);
  await choose(page, Object.fromEntries(Object.entries(FILES).reverse()));
  await expect(dialog(page)).toContainText('There is nothing to add');
  await expect(button(page, 'Import')).toBeDisabled();
  await button(page, 'Cancel').click();

  await page.getByRole('button', { name: /^Take back the import/ }).click();
  await expect(page.getByRole('dialog', { name: 'Take the' })).toContainText(
    'This goes away: 4 workouts, 2 weights',
  );
  await button(page, 'Take it back').last().click();
  await expect(page.getByText('Taken back: 4 workouts')).toBeVisible();
  expect(JSON.parse((await storedPlan(page)) ?? '')).toEqual(
    JSON.parse(before ?? ''),
  );
});

test('the user decides about the days that are taken', async ({ page }) => {
  await start(page);
  await openData(page);
  await choose(page, { 'pt1.json': [LEGS] });
  await agree(page).check();
  await button(page, 'Import 1 workout').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await openData(page);
  await choose(page, {
    'other.json': [day('2025-03-07', { Dips: [[9, 0]] })],
    'w1.json': [{ date: '2025-03-07', weight: 80 }],
    'w2.json': [{ date: '2025-03-07', weight: 81 }],
  });
  await expect(dialog(page)).toContainText('Nothing is chosen'); // by itself
  await expect(button(page, 'Import')).toBeDisabled();
  const days = region(page, 'Several workouts on one day');
  await expect(days).toContainText('“Workout” (1 exercise, 1 set)');
  await days.getByRole('button', { name: 'Add' }).click();
  await region(page, 'Different weights for one day')
    .getByRole('button', { name: '81 kg' })
    .click();
  await agree(page).check();
  await button(page, 'Import 1 workout, 1 weight').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const plan = await stored(page);
  expect(plan.workouts).toHaveLength(2);
  expect(plan.weights).toEqual({ '2025-03-07': 81 });

  // Undo takes back this import and not the one before.
  await button(page, 'Undo').click();
  await expect(page.getByText('Taken back')).toBeVisible();
  const after = await stored(page);
  expect(after.workouts).toHaveLength(1);
  expect(after.weights).toEqual({});
  expect(after.imports).toHaveLength(1);
});

test('without room nothing is imported', async ({ page }) => {
  await start(page);
  const before = await storedPlan(page);
  await openData(page);
  await choose(page);
  await agree(page).check();
  await fillUp(page);
  const add = button(page, 'Import 4 workouts, 2 weights');
  await add.click();
  await expect(dialog(page).getByRole('alert')).toContainText(
    'Nothing has changed',
  );
  await expect(page.getByText('Imported:')).toHaveCount(0);
  expect(await storedPlan(page)).toBe(before);
  await page.evaluate(() => Object.assign(window, { room: true }));
  await add.click();
  await expect(page.getByText('Imported: 4 workouts')).toBeVisible();
  expect((await stored(page)).workouts).toHaveLength(4);
});

test('a change in another tab is compared and confirmed anew', async ({
  page,
  context,
}) => {
  await start(page);
  await openData(page);
  await choose(page);
  await agree(page).check();
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('/');
  await openData(other);
  await choose(other, { 'pt1.json': [LEGS] });
  await agree(other).check();
  await button(other, 'Import 1 workout').click();
  await expect(other.getByText('Imported: 1 workout')).toBeVisible();

  const add = button(page, 'Import 3 workouts, 2 weights');
  await expect(add).toBeDisabled();
  await button(page, 'Go on with the new numbers').click();
  await add.click();
  await expect(page.getByText('Imported: 3 workouts')).toBeVisible();
  expect((await stored(page)).workouts).toHaveLength(4);
});

test('the meaning of the weights is settled later', async ({ page }) => {
  await start(page);
  await openData(page);
  await choose(page);
  await agree(page).check();
  await button(page, 'Import 4 workouts, 2 weights').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const { workouts } = await stored(page);
  await page.goto(`/gym?workout=${workouts[0]?.id}`);
  const card = region(page, 'Workout');
  await expect(card).toContainText('10 × 57 kg, weight not clear');
  await expect(card).toContainText(
    'Volume 610 kg in 2 sets. Not counted: 1 set whose weight is not clear.',
  );
  await page.goto('/gym/exercises?exercise=pull-ups');
  await button(page, 'It is only the added weight').click();
  await expect(page.getByText('not clear in 1 imported')).toHaveCount(0);
  await page.goto(`/gym?workout=${workouts[0]?.id}`);
  await expect(card).toContainText('Volume 1180 kg in 3 sets.');
});
