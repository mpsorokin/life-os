import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  region,
  storedPlan,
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
const save = (page: Page) => button(page, 'Save').click();

test('the order is kept for this screen only', async ({ page, isMobile }) => {
  await page.goto('/');
  await expect(headings(page).nth(1)).toHaveText('Tasks');
  await customize(page);
  await expect(button(page, 'Save')).toBeDisabled();
  await button(page, 'Move up: Habits').click();
  await expect(status(page)).toHaveText('Habits: place 2 of 7');
  await expect(button(page, 'Move up: Habits')).toBeFocused();
  await button(page, 'Move up: Habits').click();
  // The first card cannot go up, so the focus is on the other arrow.
  await expect(button(page, 'Move down: Habits')).toBeFocused();
  expect(await noSideScroll(page)).toBe(true);
  await save(page);
  await expect(button(page, 'Customize Today')).toBeFocused();
  await page.reload();
  await expect(headings(page).first()).toHaveText('Habits');

  await customize(page);
  await button(page, isMobile ? 'Computer' : 'Phone').click();
  expect((await frames(page)).slice(0, 3)).toEqual([
    'dayline',
    'tasks',
    'habits',
  ]);
});

test('Cancel and Restore defaults delete nothing', async ({ page }) => {
  await page.goto('/');
  await customize(page);
  await button(page, 'Hide: Tasks').click();
  await expect(button(page, 'Hide: Habits')).toBeFocused();
  await button(page, 'Cancel').click();
  await expect(button(page, 'Add a task')).toBeVisible();

  await customize(page);
  await button(page, 'Hide: Tasks').click();
  await button(page, 'Hide: Habits').click();
  await save(page);
  await expect(button(page, 'Add a task')).toHaveCount(0);
  await page.reload();
  await expect(heading(page, 'Good afternoon')).toBeVisible();
  await expect(button(page, 'Add a task')).toHaveCount(0);

  await customize(page);
  await button(page, 'Restore defaults').click();
  await save(page);
  await expect(
    page.getByRole('checkbox', { name: 'Pick up a parcel' }),
  ).toBeVisible();
  await expect(page.getByText('3 of 8 glasses')).toBeVisible();
  await expect(page.getByText('This is an example')).toBeVisible();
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
  const gym = region(page, 'Gym this week');
  await expect(gym).toContainText('This week');
  await expect(gym).toContainText('1 of 3 training days');
  await expect(page.locator('.ribbon-next')).toContainText('in 1 h 50 min');

  await page.goto('/?day=2026-12-29');
  await expect(gym).toContainText('28 December – 3 January');
  await expect(gym).toContainText('0 of 3 training days');
  await expect(region(page, 'Day summary')).toContainText('5 things planned.');
  await expect(page.locator('.ribbon-next')).toHaveCount(0);

  await page.goto('/?day=2026-12-23');
  await expect(heading(page, 'How the day went')).toBeVisible();
  await expect(page.getByText('2 of 2 tasks done.')).toBeVisible();
});

test('the gym card leads to the unfinished workout', async ({ page }) => {
  await page.goto('/gym');
  await button(page, 'Start now').click();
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

test('every card can be added and works', async ({ page, isMobile }) => {
  await page.goto('/');
  await button(page, 'My account').click();
  await page.getByRole('link', { name: 'Customize Today' }).click();
  const add = page.getByRole('button', { name: /^Add: / });
  await expect(add).toHaveCount(16);
  for (let left = 16; left > 0; left--) await add.first().click();
  await expect(add).toHaveCount(0);
  await button(page, 'Settings: Coming up').click();
  await button(page, '3 days').click();
  expect(await noSideScroll(page)).toBe(true);
  await save(page);
  // The editor shows the same cards, and the focus moves once it has closed.
  await expect(button(page, 'Customize Today')).toBeFocused();
  await expect(region(page, 'Coming up')).toContainText('next 3 days');
  expect(await noSideScroll(page)).toBe(true);

  await expect(region(page, 'Next up')).toContainText('in 1 h 50 min');
  await expect(region(page, 'Upcoming deadlines')).toContainText(
    'by 27 December, 18:00',
  );
  await expect(region(page, 'Inbox')).toContainText('4 tasks');
  await expect(region(page, 'Year progress')).toContainText('8 days left');

  // A change of the user's own task gets into the activity.
  await page.getByLabel('Quick add a task').fill('Buy milk today');
  await page.keyboard.press('Enter');
  await page.clock.setFixedTime(new Date(NOW.getTime() + 60_000));
  await page.getByRole('checkbox', { name: 'Buy milk' }).first().click();
  const activity = region(page, 'Recent activity');
  await expect(activity.getByRole('listitem').first()).toContainText('Done');
  await expect(activity.getByRole('listitem').nth(1)).toContainText('Added');

  if (isMobile) {
    const small = await page
      .locator('.today-cell :is(a, button)')
      .evaluateAll((all) =>
        all
          .map((el) => ({ el, box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.height < 44 || box.width < 40)
          .map(({ el }) => el.outerHTML.slice(0, 90)),
      );
    expect(small).toEqual([]);
  }

  await region(page, 'Mini calendar')
    .getByRole('button', { name: 'Next month' })
    .click();
  await button(page, 'Friday, 15 January').click();
  await expect(page).toHaveURL(/day=2027-01-15/);
});

test('a card is dragged by its handle', async ({ page, isMobile }) => {
  test.skip(isMobile, 'desktop only');
  await page.goto('/?customize');
  const handle = (key: string) =>
    page.locator(`[data-card=${key}] .edit-handle`);
  const from = await handle('tasks').boundingBox();
  const to = await handle('focus').boundingBox();
  if (!from || !to) throw new Error('not on the screen');
  await page.mouse.move(from.x + 40, from.y + 20);
  await page.mouse.down();
  await page.mouse.move(to.x + 40, to.y + 30, { steps: 6 });
  await expect(page.locator('.ghost')).toContainText(
    'takes the place of Focus',
  );
  await page.mouse.up();
  expect((await frames(page)).slice(0, 4)).toEqual([
    'dayline',
    'habits',
    'focus',
    'tasks',
  ]);
  await button(page, 'Medium').first().click();
  await save(page);
  await expect(headings(page).nth(3)).toHaveText('Tasks');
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
