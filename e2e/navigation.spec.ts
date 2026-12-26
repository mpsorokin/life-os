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
}) => {
  await page.goto('/planner?day=2027-01-13');
  await expect(heading(page, '11–17 January')).toBeVisible();
  await scales(page).getByRole('link', { name: 'Month' }).click();
  await expect(heading(page, 'January 2027')).toBeVisible();
  await scales(page).getByRole('link', { name: 'Year' }).click();
  await expect(heading(page, '2027')).toBeVisible();
  await page.getByRole('link', { name: '20 May' }).click();
  await expect(page.getByText('Thursday, May')).toBeVisible();
  await page.goBack();
  await expect(heading(page, '2027')).toBeVisible();

  await button(page, '2026').click();
  await expect(heading(page, '2026')).toBeVisible();
  await scales(page).getByRole('link', { name: 'Days' }).click();
  await expect(heading(page, '12–18 January')).toBeVisible();
});

test('the inbox and its counter', async ({ page }) => {
  await page.goto('/planner');
  await button(page, 'Start fresh').click();
  const inbox = page.getByRole('link', { name: /^Inbox/ });
  await expect(inbox).toHaveAccessibleName('Inbox');

  await page.getByLabel('Quick add a task').fill('Research ESP32');
  await expect(page.getByText('Goes to: Inbox')).toBeVisible();
  await page.keyboard.press('Enter');
  await expect(inbox).toHaveAccessibleName('Inbox, 1 open task');
  await inbox.click();
  await expect(page.locator('h1')).toHaveText('Inbox'); // the week has one too
  const list = region(page, 'Inbox');
  await list.getByRole('checkbox', { name: 'Research ESP32' }).click();
  await expect(inbox).toHaveAccessibleName('Inbox');
  expect(await noSideScroll(page)).toBe(true);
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
    const last = await page.locator('main > :last-child').boundingBox();
    expect((last?.y ?? 0) + (last?.height ?? 0), path).toBeLessThanOrEqual(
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
  await button(page, 'Start now').click();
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
});

test('a link to a workout that is gone says so', async ({ page }) => {
  await page.goto('/gym?workout=gone');
  await expect(region(page, 'Workout not found')).toBeFocused();
  await expect(region(page, 'Workout')).toHaveCount(0);
  await page.getByRole('link', { name: 'Open the journal' }).click();
  await expect(page).toHaveURL('/gym#journal');
  await expect(region(page, 'Past workouts')).toBeFocused();
});

test('the timer runs on from Work to Planner', async ({ page }) => {
  await page.goto('/work/time');
  await button(page, 'Start').click();
  await expect(region(page, 'Timer running')).toBeVisible();
  await sections(page).getByRole('link', { name: 'Planner' }).click();
  await expect(heading(page, '21–27 December')).toBeVisible();
  await expect(region(page, 'Timer running')).toBeVisible();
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

test('search: Escape returns the focus, nothing found offers a task', async ({
  page,
}) => {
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
});

test('search: a goal of another year, a skill and a completed step', async ({
  page,
}) => {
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
  // A step leads to the page of its goal and gets the focus there.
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
});

test('search: a note opens on its day, even without its card', async ({
  page,
}) => {
  await page.goto('/?customize');
  await button(page, 'Add: Quick notes').click();
  await button(page, 'Save').click();
  await expect(button(page, 'Customize Today')).toBeFocused();
  await button(page, 'Wednesday, 23 December').click();
  const note = page.getByRole('textbox', { name: /^Note for/ });
  await note.fill('The plumber left his ladder');
  await button(page, 'Customize Today').click();
  await button(page, 'Hide: Quick notes').click();
  await button(page, 'Save').click();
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
  // Only for this visit: the cards stay as they were chosen.
  await button(page, 'Thursday, 24 December, today').click();
  await expect(heading(page, 'Good afternoon')).toBeVisible();
  await expect(note).toHaveCount(0);
});

test('search: an exercise opens the last workout with it', async ({ page }) => {
  await page.goto('/');
  await button(page, 'Search').click();
  await search(page).fill('pull-ups');
  const option = page
    .getByRole('group', { name: 'Exercises' })
    .getByRole('option');
  await expect(option).toHaveCount(1);
  await expect(option).toContainText('Last on');
  await option.click();
  await expect(page).toHaveURL(/gym\?workout=/);
  await expect(region(page, 'Workout')).toBeFocused();
  await expect(region(page, 'Workout')).toContainText('Pull-ups');
});
