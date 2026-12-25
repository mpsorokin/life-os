import {
  button,
  expect,
  noSideScroll,
  NOW,
  openSettings,
  putPlan,
  region,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// Thursday 24 December
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const GOAL = {
  id: 'own-goal',
  year: 2027,
  title: 'Get lighter',
  why: '',
  color: '#22604f',
  steps: [],
  progress: {
    kind: 'value',
    source: 'weight',
    start: 84,
    target: 76,
    unit: '',
  },
};

async function seed(page: Page, parts: object, path: string) {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await button(page, 'Start fresh').click();
  const plan = JSON.parse((await storedPlan(page)) ?? '{}') as object;
  await putPlan(page, JSON.stringify({ ...plan, ...parts }));
  await page.goto(path);
}
const weightsOf = async (page: Page) =>
  (JSON.parse((await storedPlan(page)) ?? '{}') as { weights: object }).weights;

const field = (page: Page) => page.getByLabel('Weight, kg');
const average = (page: Page) => page.locator('.weight-value');

test('an old entry is found, corrected, deleted and brought back', async ({
  page,
}) => {
  await seed(
    page,
    { weights: { '2026-12-20': 82, '2026-12-23': 80 }, goals: [GOAL] },
    '/lifestyle/weight',
  );
  const now = region(page, 'Weight');
  await expect(now).toContainText('80.0 kg, 23 December 2026');
  await expect(average(page)).toHaveText('81.0 kg');
  await expect(now).toContainText('2 measurements, 18 Dec – 24 Dec');
  await expect(now).toContainText('No comparison');
  // No measurement today is an empty field, not a zero.
  await expect(field(page)).toHaveValue('');

  await page.getByRole('link', { name: 'Edit 20 December 2026' }).click();
  await expect(page).toHaveURL(/day=2026-12-20/);
  await expect(now.getByRole('heading').first()).toHaveText('20 December 2026');
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('82.0');
  await expect(button(page, 'Update')).toBeDisabled();
  await field(page).fill('84');
  await field(page).press('Enter');
  await expect(average(page)).toHaveText('82.0 kg');
  await expect(page.getByRole('status')).toContainText(
    'Weight for 20 December 2026 changed',
  );

  await button(page, 'Delete the entry').click();
  await expect(average(page)).toHaveText('80.0 kg');
  await expect(field(page)).toBeFocused();
  await expect(field(page)).toHaveValue('');
  const list = region(page, 'Measurements, table');
  await expect(list.getByRole('row')).toHaveCount(2);
  await button(page, 'Undo').click();
  await expect(average(page)).toHaveText('82.0 kg');
  await expect(field(page)).toHaveValue('84.0');
  await expect(list.getByRole('row')).toHaveCount(3);
  await expect(region(page, 'Goal')).toContainText('80.0 kg of 23 December');

  // Insights has the same numbers, and leads to the day.
  await page.goto('/insights?period=7&group=lifestyle');
  const fact = region(page, 'Average weight');
  await expect(fact).toContainText('82.0 kg');
  await fact.getByRole('button').click();
  await page.getByRole('link', { name: /84\.0 kg/ }).click();
  await expect(page).toHaveURL(/weight\?day=2026-12-20/);
  await expect(field(page)).toBeFocused();
});

test('what is written for yesterday stays there', async ({ page }) => {
  await seed(page, {}, '/lifestyle/weight');
  const date = page.getByLabel('Day of weighing');
  await date.fill('2026-12-23');
  await expect(date).toBeFocused();
  await expect(page).toHaveURL(/day=2026-12-23/);
  await page.reload();
  await expect(date).toHaveValue('2026-12-23');
  await field(page).fill('80,4');
  await button(page, 'Record').click();
  await expect.poll(() => weightsOf(page)).toEqual({ '2026-12-23': 80.4 });

  // What was typed for one day does not go to another.
  await field(page).fill('81');
  await button(page, 'Back to today').click();
  await expect(field(page)).toHaveValue('');
  await expect(date).toHaveValue('2026-12-24');
  await expect(button(page, 'Record')).toBeDisabled();

  // A day ahead is not taken, by the field or by the address.
  await date.fill('2026-12-30');
  await field(page).fill('80');
  await expect(page.getByText('Choose a day up to today.')).toBeVisible();
  await expect(button(page, 'Record')).toBeDisabled();
  await page.goto('/lifestyle/weight?day=2026-12-30');
  await expect(date).toHaveValue('2026-12-24');
  expect(await weightsOf(page)).toEqual({ '2026-12-23': 80.4 });
});

test('a wrong weight says what is taken', async ({ page }) => {
  await seed(page, {}, '/lifestyle/weight');
  await field(page).fill('8');
  await field(page).blur();
  await expect(page.getByRole('alert')).toHaveText(
    'A weight from 20 to 400 kg.',
  );
  await expect(button(page, 'Record')).toBeDisabled();
});

test('the periods, and the entries before them', async ({ page }) => {
  await seed(
    page,
    {
      weights: {
        '2025-12-01': 84.25,
        '2026-10-10': 82,
        '2026-10-12': 82,
        '2026-12-24': 80,
      },
    },
    '/lifestyle/weight',
  );
  const chart = region(page, 'Chart');
  const list = region(page, 'Measurements');
  await expect(chart).toContainText('it takes two measurements');
  await expect(list).toContainText('1 in the period');
  await chart.getByRole('button', { name: '90 days' }).click();
  await expect(page).toHaveURL(/period=90/);
  await expect(
    chart.getByRole('img', { name: 'Weight, from 80.0 kg to 82.0 kg' }).first(),
  ).toBeVisible();
  await expect(list).toContainText('3 in the period');
  await button(page, 'Show all: 4').click();
  await list.getByRole('link', { name: 'Edit 1 December 2025' }).click();
  await expect(page).toHaveURL(/period=90&day=2025-12-01/);
  await expect(field(page)).toHaveValue('84.3');
  await expect(button(page, 'Update')).toBeDisabled();
  expect(await weightsOf(page)).toHaveProperty('2025-12-01', 84.25);
  for (const name of ['30 days', '6 weeks', 'Year']) {
    await chart.getByRole('button', { name }).click();
    expect(await noSideScroll(page), name).toBe(true);
  }
});

test('Today takes the weight and says how it changes', async ({ page }) => {
  await seed(page, { weights: { '2026-12-16': 80 } }, '/?customize');
  await button(page, 'Add: Weight trend').click();
  await button(page, 'Save').click();
  const card = region(page, 'Weight trend');
  await expect(card).toContainText('No measurements');
  await field(page).fill('80');
  await field(page).press('Enter');
  await expect(card).toContainText(
    '1 measurement. No change from the 7 days before',
  );
  await expect.poll(() => weightsOf(page)).toMatchObject({ '2026-12-24': 80 });
  // The page of another day does not offer to write for today.
  await page.goto('/?day=2026-12-23');
  await expect(card).toContainText('1 measurement');
  await expect(field(page)).toHaveCount(0);
  await page.goto('/gym');
  await page.getByRole('link', { name: 'Body weight' }).click();
  await expect(average(page)).toHaveText('80.0 kg');
});

test('a goal by the weight is made from its page', async ({ page }) => {
  await seed(page, { weights: { '2026-12-23': 80 } }, '/lifestyle/weight');
  await page.getByRole('link', { name: 'Set a target weight' }).click();
  const dialog = page.getByRole('dialog', { name: 'New goal' });
  await expect(dialog.getByLabel('From, kg')).toHaveValue('80.0');
  await dialog.getByLabel('What I want').fill('Get lighter');
  await dialog.getByLabel('To, kg').fill('76');
  await dialog.getByRole('button', { name: 'Add' }).click();
  await expect(page).toHaveURL(/\/goals\/[\w-]+$/);
  await page.goto('/lifestyle/weight');
  const goal = region(page, 'Goal');
  await expect(goal).toContainText('From 80.0 kg to 76.0 kg');
  await field(page).fill('78');
  await field(page).press('Enter');
  await expect(goal).toContainText('50%');
  await goal.getByRole('link', { name: 'Get lighter' }).click();
  await expect(page.getByRole('heading', { level: 1 })).toHaveText(
    'Get lighter',
  );

  // Closed without saving, it does not come back with a reload.
  await page.goto('/goals?new=weight');
  await expect(dialog).toBeVisible();
  await expect(page).toHaveURL(/\/goals$/);
  await page.reload();
  await expect(dialog).toHaveCount(0);
});

test('pounds are kept as they are typed', async ({ page }) => {
  await seed(page, { weights: { '2026-12-23': 80 } }, '/lifestyle/weight');
  await openSettings(page, 'My profile');
  await button(page, 'Pounds').click();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
  const pounds = page.getByLabel('Weight, lb');
  await pounds.fill('176,4');
  await pounds.press('Enter');
  await expect(region(page, 'Weight')).toContainText('176.4 lb, 24 December');
  await page.reload();
  await expect(pounds).toHaveValue('176.4');
  await expect(button(page, 'Update')).toBeDisabled();
  expect(await weightsOf(page)).toEqual({
    '2026-12-23': 80,
    '2026-12-24': 80.01,
  });
});
