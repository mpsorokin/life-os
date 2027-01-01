import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  openDaySummary,
  region,
  saveToday,
  standaloneLine,
  showAllTasks,
  storedPlan,
  taskCheckbox,
  test,
  type Page,
} from './fixtures.ts';

// The cards of Today and their editor
test.use({ contextOptions: { reducedMotion: 'reduce' } });

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const status = (page: Page) => region(page, 'Changes').getByRole('status');
const headings = (page: Page) =>
  page.locator('.today-cell').getByRole('heading', { level: 2 });
const frames = (page: Page) =>
  page
    .locator('[data-card]')
    .evaluateAll((all) => all.map((el) => el.getAttribute('data-card')));

async function customize(page: Page) {
  await button(page, 'Customize Today').click();
  await expect(heading(page, 'Customize Today')).toBeVisible();
}
const save = (page: Page) => saveToday(page);

test('week controls keep their position across dates and both looks', async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 740 });
  await page.goto('/');
  const week = page.getByRole('group', { name: 'Week', exact: true });
  const current = week.locator('[aria-current="date"]');
  const reset = button(page, 'Back to today');
  await expect(week).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const positions = () =>
    page
      .locator('.hero-week button, .hero-date :is(button, a)')
      .evaluateAll((nodes) =>
        nodes.map((node) => {
          const { x, y, width, height } = node.getBoundingClientRect();
          return [x, y, width, height];
        }),
      );
  const initial = await positions();
  for (const look of ['Compact', 'Usual']) {
    if (look === 'Usual') {
      await customize(page);
      await button(page, look).click();
      await save(page);
      await expect(week).toBeVisible();
    }
    await expect(reset).toBeDisabled();
    await button(page, 'Wednesday, 23 December').click();
    await expect(
      page.getByRole('link', { name: 'Open in Planner' }),
    ).toHaveAttribute('href', '/planner?day=2026-12-23');
    expect(await positions()).toEqual(initial);
    await current.press('End');
    await expect(current).toHaveAccessibleName('Sunday, 27 December');
    await current.press('ArrowRight');
    await expect(current).toHaveAccessibleName('Monday, 28 December');
    await expect(current).toBeFocused();
    await current.press('ArrowLeft');
    await button(page, 'Next week').click();
    await expect(page).toHaveURL(/day=2027-01-03/);
    await expect(button(page, 'Plan this day')).toBeVisible();
    expect(await positions()).toEqual(initial);
    await button(page, 'Previous week').click();
    await current.press('Home');
    await expect(current).toHaveAccessibleName('Monday, 21 December');
    await reset.click();
    await expect(current).toHaveAccessibleName('Thursday, 24 December, today');
    await expect(reset).toBeDisabled();
    expect(await positions()).toEqual(initial);
    expect(await noSideScroll(page)).toBe(true);
  }
});

test('screen and look switches stay put while editing both layouts', async ({
  page,
  isMobile,
}) => {
  await page.goto('/planner');
  await page.goto('/?day=2026-12-23');
  await customize(page);
  const controls = page.locator(
    '.today-editor .head-actions button, .edit-bar button',
  );
  const positions = () =>
    controls.evaluateAll((nodes) =>
      nodes.map((node) => node.getBoundingClientRect().toJSON()),
    );
  await page.evaluate(() => document.fonts.ready);
  const before = await positions();
  await button(page, 'Preview').click();
  await expect(page.locator('.edit-top')).toBeVisible();
  await button(page, 'Usual').click();
  expect(await positions()).toEqual(before);
  await button(page, isMobile ? 'Computer' : 'Phone').click();
  await expect(button(page, 'Compact')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Usual').click();
  await expect(button(page, 'Save Computer and Phone')).toBeEnabled();
  expect(await positions()).toEqual(before);
  await button(page, 'Restore defaults').click();
  await expect(button(page, 'Compact')).toHaveAttribute('aria-pressed', 'true');
  await button(page, isMobile ? 'Phone' : 'Computer').click();
  await expect(button(page, 'Usual')).toHaveAttribute('aria-pressed', 'true');
  expect(await positions()).toEqual(before);
  await save(page);
  await expect(button(page, 'Customize Today')).toBeFocused();
  await expect(page).toHaveURL(/\?day=2026-12-23$/);
  await page.reload();
  await expect(page.locator('.today-top')).toBeVisible();
  await expect(page.locator('.today-top')).not.toHaveAttribute('data-compact');
  await page.goBack();
  await expect(page).toHaveURL(/\/planner$/);
});

test('mini calendar holds six rows and follows the selected day after browsing', async ({
  page,
}) => {
  await page.goto('/');
  await customize(page);
  await button(page, 'Add: Mini calendar').click();
  await save(page);
  const calendar = region(page, 'Mini calendar');
  const heading = calendar.getByRole('heading');
  const next = calendar.getByRole('button', { name: 'Next month' });
  await expect(heading).toHaveText('December 2026');
  const height = await calendar.evaluate(
    (el) => el.getBoundingClientRect().height,
  );
  await next.click();
  await next.click();
  await expect(heading).toHaveText('February 2027');
  expect(
    await calendar.evaluate((el) => el.getBoundingClientRect().height),
  ).toBe(height);
  await calendar.getByRole('button', { name: 'Previous month' }).click();
  await calendar.getByRole('button', { name: 'Friday, 1 January' }).click();
  await expect(page).toHaveURL(/day=2027-01-01/);
  await calendar.getByRole('button', { name: 'Previous month' }).click();
  await calendar.getByRole('button', { name: 'Friday, 1 January' }).click();
  await expect(heading).toHaveText('January 2027');
  await button(page, 'Back to today').click();
  await expect(heading).toHaveText('December 2026');
  await expect(calendar.locator('[aria-current]')).toHaveAccessibleName(
    'Thursday, 24 December, today',
  );
});

test('task page controls do not follow the length of the list', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Add a task').click();
  await page.getByLabel('What to do').fill('Review the next steps');
  await page.keyboard.press('Enter');
  await button(page, 'Add a task').click();
  await page.getByLabel('What to do').fill('Next page');
  await page.keyboard.press('Enter');
  await showAllTasks(page);
  const pages = page.getByRole('group', { name: 'Pages of the list' }).first();
  const next = pages.getByRole('button', { name: 'Next page' });
  const previous = pages.getByRole('button', { name: 'Previous page' });
  await expect(previous).toBeDisabled();
  await pages.scrollIntoViewIfNeeded();
  const before = await pages.boundingBox();
  await next.click();
  await expect(next).toBeDisabled();
  expect(await pages.boundingBox()).toEqual(before);
  await previous.click();
  await expect(previous).toBeDisabled();
  expect(await pages.boundingBox()).toEqual(before);
});

test('the order is kept for this screen only', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(headings(page).first()).toHaveText('Tasks');
  await customize(page);
  await expect(button(page, 'Save')).toBeDisabled();
  await button(page, 'Move up: Habits').click();
  await expect(status(page)).toHaveText('Habits: place 1 of 5');
  await expect(button(page, 'Move down: Habits')).toBeFocused();
  expect(await noSideScroll(page)).toBe(true);
  await save(page);
  await expect(button(page, 'Customize Today')).toBeFocused();
  await page.reload();
  await expect(headings(page).first()).toHaveText('Habits');

  await customize(page);
  await button(page, isMobile ? 'Computer' : 'Phone').click();
  expect((await frames(page)).slice(0, 3)).toEqual([
    'tasks',
    'habits',
    'focus',
  ]);
});

test('Cancel and Restore defaults delete nothing', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await button(page, 'Hide: Tasks').click();
  await expect(button(page, 'Hide: Habits')).toBeFocused();
  await button(page, 'Cancel').click();
  await button(page, 'Leave without saving').click();
  await expect(button(page, 'Add a task')).toBeVisible();

  await customize(page);
  await button(page, 'Hide: Tasks').click();
  await button(page, 'Hide: Habits').click();
  await save(page);
  await expect(button(page, 'Add a task')).toHaveCount(0);
  await page.reload();
  await expect(heading(page, 'Today')).toBeVisible();
  await expect(button(page, 'Add a task')).toHaveCount(0);

  await customize(page);
  await button(page, 'Restore defaults').click();
  await save(page);
  await expect(await taskCheckbox(page, 'Pick up a parcel')).toBeVisible();
  await expect(page.getByText('3 of 8 glasses')).toBeVisible();
  await expect(page.getByText('Demo data', { exact: true })).toBeVisible();
});

test('a hidden timer goes on in a strip', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await button(page, 'Start focus').click();
  await customize(page);
  await button(page, 'Hide: Focus').click();
  await save(page);
  const strip = region(page, 'Focus session');
  await page.clock.runFor(60_000);
  await expect(strip.getByRole('timer')).toHaveText(/^2[34]:/);
  await page.clock.runFor(60_000);
  await strip.getByRole('button', { name: 'Finish and record' }).click();
  await expect(strip).toHaveCount(0);
  await expect(page.getByText('Focus: 2 min recorded')).toBeVisible();
});

test('focus goes on on other pages and after a reload', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await expect(page.getByText('25 min today')).toBeVisible();
  await button(page, 'Start focus').click();
  await page.clock.fastForward('05:00');
  // The clock is drawn by whole seconds, so the first reading can be 20:01.
  await expect(page.getByRole('timer')).toHaveText(/^20:0[01]$/);

  await button(page, 'Pause').click();
  const paused = await page.getByRole('timer').textContent();
  await page.clock.fastForward('10:00');
  await page.reload();
  await expect(page.getByRole('timer')).toHaveText(paused ?? '');

  await button(page, 'Start focus').click();
  await page.getByRole('link', { name: 'Lifestyle' }).click();
  await page.clock.fastForward('20:01');
  await expect(page.getByRole('status')).toContainText(
    'Focus: 25 min recorded',
  );
  await page.getByRole('link', { name: 'Today' }).click();
  await expect(page.getByText('50 min today')).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText('25:00');
});

test('No task stays chosen while a task is being tracked', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await showAllTasks(page);
  await button(page, 'Start the timer: Pick up a parcel').click();
  const chosen = page.getByLabel('Task to focus on');
  await expect(chosen).not.toHaveValue('');
  await chosen.selectOption('');
  await expect(chosen).toHaveValue('');
  await page
    .getByRole('group', { name: 'How many minutes' })
    .getByText('50 min')
    .click();
  await expect(chosen).toHaveValue('');
  await button(page, 'Start focus').click();
  await expect(chosen).toHaveCount(0);
  await expect(page.getByText('Pick up a parcel').first()).toBeVisible();
  await page.clock.fastForward('01:00');
  await button(page, 'Finish and record').click();
  await expect
    .poll(async () => {
      const plan = JSON.parse((await storedPlan(page)) ?? '{}') as {
        focus?: { task?: string }[];
      };
      return plan.focus?.at(-1);
    })
    .toEqual(expect.objectContaining({ minutes: 1 }));
  const last = JSON.parse((await storedPlan(page)) ?? '{}') as {
    focus?: { task?: string }[];
  };
  expect(last.focus?.at(-1)?.task).toBeUndefined();
});

test('the gym follows the chosen week, relative time does not', async ({
  page,
}) => {
  await page.goto('/');
  await standaloneLine(page);
  const gym = region(page, 'Gym this week');
  await expect(gym).toContainText('This week');
  await expect(gym).toContainText('1 of 3 training days');
  await expect(page.locator('.ribbon-next')).toContainText('in 1 h 50 min');

  await page.goto('/?day=2026-12-29');
  await expect(gym).toContainText('28 December – 3 January');
  await expect(gym).toContainText('0 of 3 training days');
  const summary = region(page, 'Day summary');
  await openDaySummary(page);
  await expect(summary).toContainText('5 things planned.');
  await expect(page.locator('.ribbon-next')).toHaveCount(0);

  await page.goto('/?day=2026-12-23');
  await expect(heading(page, 'Wednesday, 23 December')).toBeVisible();
  await expect(page.getByText('2 of 2 tasks done.')).toBeVisible();
});

test('the gym card leads to the unfinished workout', async ({ page }) => {
  await page.goto('/gym');
  await button(page, 'Start without a plan').click();
  await expect(region(page, 'New workout')).toBeFocused();
  await expect(page).toHaveURL(/workout=/);
  const address = page.url();
  await page.getByLabel('Pull-ups, set 1, reps').fill('5');
  await page.goto('/');
  const card = region(page, 'Gym this week');
  await card.getByRole('link', { name: 'Continue the workout' }).click();
  await expect(page).toHaveURL(address);
  await expect(page.getByLabel('Pull-ups, set 1, reps')).toHaveValue('5');
  await page.goBack();
  await expect(card).toBeVisible();
});

test('the tasks of the week fold away', async ({ page }) => {
  await page.goto('/');
  const week = region(page, 'For the week');
  const toggle = week.getByRole('button', { name: /^For the week/ });
  await toggle.click();
  await expect(week.getByText('Prepare interview questions')).toHaveCount(0);
  await page.reload();
  await expect(toggle).toHaveAttribute('aria-expanded', 'false');
  await toggle.click();
  await expect(week.getByText('Prepare interview questions')).toBeVisible();
});

test('every card can be added and works', async ({ page }) => {
  await page.goto('/');
  await button(page, 'My account').click();
  await page.getByRole('link', { name: 'Customize Today' }).click();
  const add = page.getByRole('button', { name: /^Add: / });
  await expect(button(page, 'Add: Python course')).toBeVisible();
  await expect(add).toHaveCount(19);
  for (let left = await add.count(); left > 0; left--)
    await add.first().click();
  await expect(add).toHaveCount(0);
  await button(page, 'Settings: Coming up').click();
  await button(page, '3 days').click();
  expect(await noSideScroll(page)).toBe(true);
  await save(page);
  // The editor shows the same cards, and the focus moves once it has closed.
  await expect(button(page, 'Customize Today')).toBeFocused();
  await expect(region(page, 'Coming up')).toContainText('next 3 days');
  expect(await noSideScroll(page)).toBe(true);
});

test('a card is dragged by its handle', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop only');
  await page.goto('/?customize');
  const handle = (key: string) =>
    page.locator(`[data-card=${key}] .edit-handle`);
  await handle('tasks').scrollIntoViewIfNeeded();
  const from = await handle('tasks').boundingBox();
  if (!from) throw new Error('not on the screen');
  await page.mouse.move(from.x + 40, from.y + 20);
  await page.mouse.down();
  await handle('focus').scrollIntoViewIfNeeded();
  const to = await handle('focus').boundingBox();
  if (!to) throw new Error('not on the screen');
  await page.mouse.move(to.x + 40, to.y + 30, { steps: 6 });
  await expect(page.locator('.ghost')).toContainText(
    'takes the place of Focus',
  );
  await page.mouse.up();
  expect((await frames(page)).slice(0, 4)).toEqual([
    'habits',
    'focus',
    'tasks',
    'gym',
  ]);
  await button(page, 'Medium').first().click();
  await save(page);
  await expect(headings(page).nth(2)).toHaveText('Tasks');
  await expect(page.locator('.today-cell[data-size=M]')).toHaveCount(1);
});

test('on another day nothing counts from now without saying so', async ({
  page,
}) => {
  await page.goto('/?customize');
  for (const name of ['Next up', 'Coming up', 'Upcoming deadlines', 'Tomorrow'])
    await button(page, `Add: ${name}`).click();
  await save(page);
  await expect(region(page, 'Next up')).toContainText('in 1 h 50 min');
  await expect(region(page, 'Tomorrow')).toContainText('25 December');
  await expect(region(page, 'Coming up')).toContainText('next 7 days');

  for (const [day, next] of [
    ['2026-10-12', '13 October'],
    ['2026-12-25', '26 December'],
    ['2026-12-31', '1 January'],
  ] as const) {
    await page.goto(`/?day=${day}`);
    const card = region(page, 'The next day');
    await expect(card).toContainText(next);
    await expect(region(page, 'Next up')).toHaveCount(0);
    await expect(region(page, 'Tomorrow')).toHaveCount(0);
    for (const name of ['Coming up', 'Upcoming deadlines'])
      await expect(region(page, name)).toContainText('7 days from today');
  }
  await region(page, 'The next day')
    .getByRole('link', { name: /the day$/ })
    .click();
  await expect(page).toHaveURL(/day=2027-01-01/);
});
