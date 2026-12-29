import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  putPlan,
  region,
  saveToday,
  storedPlan,
  test,
  type Page,
} from './fixtures.ts';

// The main sections, the day between scales and search
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const sections = (page: Page) =>
  page.getByRole('navigation', { name: 'Sections' });
const scales = (page: Page) =>
  page.getByRole('navigation', { name: 'Planner view' });
const search = (page: Page) => page.getByRole('combobox', { name: 'What to' });

test('the selected day goes from the week to the month and the year', async ({
  page,
  isMobile,
}) => {
  const week = (full: string, brief: string) => (isMobile ? brief : full);
  await page.goto('/planner?day=2027-01-13');
  await expect(heading(page, week('11–17 January', '11–17 Jan'))).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await scales(page).getByRole('link', { name: 'Hours' }).click();
  await expect(heading(page, week('11–17 January', '11–17 Jan'))).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await scales(page).getByRole('link', { name: 'Month' }).click();
  await expect(heading(page, 'January 2027')).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await scales(page).getByRole('link', { name: 'Year' }).click();
  await expect(heading(page, '2027')).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await page.getByRole('link', { name: '20 May' }).click();
  await expect(page.getByText('Thursday, May')).toBeVisible();
  await page.goBack();
  await expect(heading(page, '2027')).toBeVisible();

  await button(page, '2026').click();
  await expect(heading(page, '2026')).toBeVisible();
  await scales(page).getByRole('link', { name: 'Days' }).click();
  await expect(heading(page, week('12–18 January', '12–18 Jan'))).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await page.goto('/planner/nonsense');
  await expect(page).toHaveURL(/\/planner$/);
  await page.goto('/no-such-page');
  await expect(heading(page, 'Good afternoon')).toBeVisible();
});

test('seven sections fit 360px and leave the end of the page free', async ({
  page,
}) => {
  await page.setViewportSize({ width: 360, height: 740 });
  for (const path of [
    '/',
    '/planner',
    '/goals',
    '/lifestyle/weight',
    '/gym',
    '/gym/exercises',
    '/gym/templates',
    '/reading',
  ]) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    await expect(sections(page).getByRole('link')).toHaveCount(7);
    for (const link of await sections(page).getByRole('link').all()) {
      const box = await link.boundingBox();
      expect(box?.x).toBeGreaterThanOrEqual(0);
      expect((box?.x ?? 0) + (box?.width ?? 0)).toBeLessThanOrEqual(360);
    }
    expect(await noSideScroll(page), path).toBe(true);
    await page.evaluate(() => window.scrollTo(0, document.body.scrollHeight));
    const menu = await sections(page).boundingBox();
    const last = page.locator('main > :last-child');
    const box = await last.boundingBox();
    // The reading library paints down to the menu; its padding keeps the content free.
    const pad = await last.evaluate(
      (el) => parseFloat(getComputedStyle(el).paddingBottom) || 0,
    );
    expect((box?.y ?? 0) + (box?.height ?? 0) - pad, path).toBeLessThanOrEqual(
      menu?.y ?? 0,
    );
  }
});

test('Gym has its own section and keeps old workout links', async ({
  page,
}) => {
  await page.goto('/lifestyle/habits');
  const lifestyle = page.getByRole('navigation', { name: 'Lifestyle view' });
  await expect(lifestyle.getByRole('link')).toHaveText([
    'Habits',
    'Weight',
    'Nutrition',
  ]);
  const gym = sections(page).getByRole('link', { name: 'Gym', exact: true });
  await gym.click();
  await expect(page).toHaveURL('/gym');
  await expect(heading(page, 'Gym')).toBeVisible();
  await expect(lifestyle).toHaveCount(0);
  await page.locator('.gym-log a').first().click();
  const id = await region(page, 'Workout').evaluate((element) => element.id);
  expect(id).toBeTruthy();
  const search = `?workout=${id}`;
  await page.goto(`/lifestyle/gym${search}#details`);
  await expect(page).toHaveURL(`/gym${search}#details`);
  await expect(region(page, 'Workout')).toBeFocused();
  await expect(region(page, 'Workout')).toHaveAttribute('id', id);
  await expect(gym).toHaveAttribute('aria-current', 'page');
  await expect(sections(page).locator('[aria-current]')).toHaveCount(1);
});

test('Back from a workout keeps the filters and the place in the journal', async ({
  page,
}) => {
  await page.goto('/gym');
  await button(page, 'Start without a plan').click();
  await expect.poll(() => storedPlan(page)).toBeTruthy();
  const plan = JSON.parse((await storedPlan(page)) ?? '{}') as object;
  const days = ['01', '03', '05', '05', '07', '09', '11'];
  const workouts = days.map((day, i) => ({
    id: `own-${i}`,
    date: `2026-12-${day}`,
    name: i === 6 ? 'Legs' : `Upper ${i}`,
    done: true,
    items: [{ exercise: i % 2 ? 'Dips' : 'Pull-ups', sets: [8] }],
  }));
  await putPlan(page, JSON.stringify({ ...plan, workouts }));
  await page.goto('/gym');

  const journal = region(page, 'Past workouts');
  const names = journal.locator('.gym-log b');
  await expect(names).toHaveCount(6);
  await button(page, 'Show more: 1 workout left').click();
  await expect(names).toHaveText([
    'Legs',
    ...[5, 4, 3, 2, 1, 0].map((i) => `Upper ${i}`),
  ]);
  await expect(journal.getByRole('link', { name: /^Upper 0/ })).toBeFocused();

  const y = await page.evaluate(() => scrollY);
  await journal.getByRole('link', { name: /^Upper 0/ }).click();
  await expect(region(page, 'Workout')).toBeFocused();
  await page.goBack();
  await expect(names).toHaveCount(7);
  await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);

  // The focus stays in the field, also with an open workout
  await journal.getByRole('link', { name: /^Upper 0/ }).click();
  await expect(region(page, 'Workout')).toBeFocused();
  const field = page.getByLabel('Name contains');
  await field.pressSequentially('upper');
  await expect(field).toBeFocused();
  await expect(field).toHaveValue('upper');
  await page
    .getByLabel('Exercise', { exact: true })
    .selectOption({ label: 'Dips' });
  await expect(names).toHaveText(['Upper 5', 'Upper 3', 'Upper 1']);
  await expect(journal).toContainText('3 of 7');
  await page.getByRole('link', { name: 'Back to the journal' }).click();
  await expect(journal).toBeFocused();
  await expect(names).toHaveCount(3);
  await field.fill('nothing like it');
  await expect(journal).toContainText('No workouts match these filters.');
  await button(page, 'Clear the filters').click();
  await expect(names).toHaveCount(6);
  await expect(field).toBeFocused();
  expect(await noSideScroll(page)).toBe(true);

  await page.goto('/gym?workout=gone');
  await expect(region(page, 'Workout not found')).toBeFocused();
  await expect(region(page, 'Workout')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open the journal' }).click();
  await expect(page).toHaveURL('/gym#journal');
  await expect(region(page, 'Past workouts')).toBeFocused();
});

test('search: the keyboard opens a task on its day', async ({ page }) => {
  await page.goto('/gym');
  await expect(heading(page, 'Gym')).toBeVisible();
  // The heading is there a moment before the page listens to the keyboard.
  await expect(async () => {
    await page.keyboard.press('Control+Shift+F');
    await expect(search(page)).toBeFocused({ timeout: 500 });
  }).toPass();
  await search(page).fill('recruiter');
  const option = page.getByRole('option', { name: /^Call with a recruiter/ });
  await expect(option).toHaveAttribute('aria-selected', 'true');
  expect(await noSideScroll(page)).toBe(true);
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('What to do')).toHaveValue(
    'Call with a recruiter',
  );
  await page.keyboard.press('Escape');
  await expect(
    page.getByRole('checkbox', { name: 'Call with a recruiter' }),
  ).toBeVisible();
});

test('search: goals, notes, exercises and Insights', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Search').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button(page, 'Search')).toBeFocused();

  await page.keyboard.press('Enter');
  await search(page).fill('Fix the bicycle');
  await button(page, /^Create the task/).click();
  await expect(page.getByLabel('What to do')).toHaveValue('Fix the bicycle');
  await page.keyboard.press('Enter');
  await page.goto('/planner/inbox');
  await expect(
    region(page, 'Inbox').getByText('Fix the bicycle'),
  ).toBeVisible();

  await page.goto('/');
  await button(page, 'Search').click();
  await search(page).fill('insig');
  await page.getByRole('option', { name: /Insights/ }).click();
  await expect(heading(page, 'Insights')).toBeVisible();

  await page.goto('/goals');
  await button(page, 'Add goal').click();
  await page.getByLabel('What I want').fill('Learn Spanish');
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Learn Spanish')).toBeVisible();
  await page.goto('/goals');
  await button(page, '2026').click();
  await expect(region(page, 'Learn Spanish')).toHaveCount(0);
  await button(page, 'Search').click();
  await search(page).fill('spanish');
  await page.keyboard.press('Enter');
  await expect(heading(page, 'Learn Spanish')).toBeVisible();
  await button(page, 'Search').click();
  await search(page).fill('five interviews');
  await page.keyboard.press('Enter');
  await expect(heading(page, 'A frontend job')).toBeVisible();
  await expect(
    region(page, 'Steps')
      .getByRole('listitem')
      .filter({ hasText: 'Go through five interviews' }),
  ).toBeFocused();

  await page.goto('/goals/roadmaps');
  await button(page, 'New roadmap').click();
  await page.getByLabel('Name', { exact: true }).fill('Cooking');
  await page.keyboard.press('Enter');
  await button(page, 'Add a skill').click();
  await page.getByLabel('Name', { exact: true }).fill('Bread');
  await page.getByLabel('Step 1', { exact: true }).fill('Bake a sourdough');
  await page.keyboard.press('Enter');
  await page.getByRole('checkbox', { name: 'Bake a sourdough' }).click();

  await page.goto('/');
  await button(page, 'Search').click();
  await search(page).fill('sourdough');
  await expect(page.getByRole('dialog').getByRole('option')).toHaveCount(0);
  await button(page, 'Show completed: 1').click();
  await page.getByRole('option', { name: /^Bake a sourdough/ }).click();
  await expect(heading(page, 'Roadmaps')).toBeVisible();
  await expect(
    page.getByRole('checkbox', { name: 'Bake a sourdough' }),
  ).toBeVisible();

  await page.goto('/?customize');
  await button(page, 'Add: Quick notes').click();
  await saveToday(page);
  await expect(button(page, 'Customize Today')).toBeFocused();
  await button(page, 'Wednesday, 23 December').click();
  const note = page.getByRole('textbox', { name: /^Note for/ });
  await note.fill('The plumber left his ladder');
  await button(page, 'Customize Today').click();
  await button(page, 'Hide: Quick notes').click();
  await saveToday(page);
  await expect(note).toHaveCount(0);

  await page.goto('/goals');
  await button(page, 'Search').click();
  await search(page).fill('plumber');
  await expect(
    page.getByRole('listbox', { name: 'Found' }).getByRole('option'),
  ).toContainText('Note for 23 December 2026');
  await page.keyboard.press('Enter');
  await expect(note).toHaveValue('The plumber left his ladder');
  await expect(region(page, 'Quick notes')).toBeFocused();
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Thursday, 24 December, today').click();
  await expect(heading(page, 'Good afternoon')).toBeVisible();
  await expect(note).toHaveCount(0);

  await page.goto('/gym');
  await button(page, 'Start without a plan').click();
  await expect(region(page, 'New workout')).toBeVisible();
  await expect.poll(() => storedPlan(page)).toBeTruthy();
  const plan = JSON.parse((await storedPlan(page)) ?? '{}') as object;
  await putPlan(
    page,
    JSON.stringify({
      ...plan,
      workouts: [
        {
          id: 'own-Legs',
          date: '2026-12-10',
          name: 'Legs',
          done: true,
          items: [{ exercise: 'Dips', sets: [8, 7] }],
        },
      ],
    }),
  );
  await page.goto('/gym');
  const find = async (query: string) => {
    await button(page, 'Search').click();
    await search(page).fill(query);
    await page
      .getByRole('group', { name: 'Exercises' })
      .getByRole('option')
      .first()
      .click();
  };
  await find('dips');
  await expect(page).toHaveURL('/gym?workout=own-Legs');
  await find('leg press');
  await expect(page).toHaveURL('/gym/exercises?exercise=leg-press');
  await expect(region(page, 'Exercise')).toBeFocused();
});
