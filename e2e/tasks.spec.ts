import {
  button,
  expect,
  expectPlanFor,
  noSideScroll,
  NOW,
  openWeekFold,
  region,
  showAllTasks,
  taskCheckbox,
  test,
  type Page,
} from './fixtures.ts';

// Weeks, deadlines, repeats, own columns and the timer of a task
test.use({ contextOptions: { reducedMotion: 'reduce' } });

const box = (page: Page, name: string) =>
  page.getByRole('checkbox', { name, exact: true });

test('a task for the week and a task with a deadline', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await button(page, 'Add for the week').click();
  await page.getByLabel('What to do').fill('Sort out the wardrobe');
  await expect(page.getByLabel('Which week')).toHaveValue('2026-12-21');
  await page.keyboard.press('Enter');
  const week = region(page, 'For the week');
  await expect(week.getByText('Sort out the wardrobe')).toBeVisible();

  await button(page, 'Add a task').click();
  await page.getByLabel('What to do').fill('Hand in the report');
  await button(page, 'Inbox').click();
  await page.getByLabel('Deadline, if any').fill('2026-12-24');
  await page.getByLabel('By what time').fill('14:00');
  await page.keyboard.press('Enter');
  const deadlines = region(page, 'Deadlines');
  await expect(deadlines).toContainText('by 24 December, 14:00');
  expect(await noSideScroll(page)).toBe(true);

  await page.goto('/planner');
  await expect(
    region(page, 'Thursday, 24 December').getByText('Hand in the report'),
  ).toBeVisible();
  await openWeekFold(page, 'For the week');
  await expect(week.getByText('Sort out the wardrobe')).toBeVisible();
  await page.goto('/planner?day=2026-12-30');
  await openWeekFold(page, 'For the week');
  await expect(week.getByText('Sort out the wardrobe')).toHaveCount(0);

  // Not done in time, both are still seen on Today.
  await page.clock.setFixedTime(new Date('2026-12-29T09:00:00+03:00'));
  await page.goto('/');
  await expect(week.getByText('Sort out the wardrobe')).toBeVisible();
  await box(page, 'Hand in the report').click();
  await expect(deadlines.getByText('Hand in the report')).toHaveCount(0);
});

test('a task of the week moves to a day and back', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'desktop only');
  await page.clock.setFixedTime(NOW);
  await page.goto('/planner');
  await openWeekFold(page, 'For the week');
  const title = 'Prepare interview questions';
  const friday = region(page, 'Friday, 25 December');
  const week = region(page, 'For the week');
  // The same task is in the top three as well.
  const row = page
    .locator('.week-day')
    .getByRole('listitem')
    .filter({ hasText: title });
  await row.dragTo(friday);
  await expect(friday.getByText(title)).toBeVisible();
  await expect(week.getByText(title)).toHaveCount(0);
  await row.dragTo(week);
  await expect(week.getByText(title)).toBeVisible();
  await expect(page.getByRole('status')).toContainText(
    'week of 21–27 December',
  );
});

test('repeat: one is done, the later ones changed and cancelled', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await page.getByLabel('Quick add a task').fill('Stand-up every day 9:00');
  await expectPlanFor(page, 'Thu, 24 December, 09:00, every day');
  await page.keyboard.press('Enter');
  await (await taskCheckbox(page, 'Stand-up')).click();
  await expect(await taskCheckbox(page, 'Stand-up')).toBeChecked();
  await page.goto('/?day=2026-12-25');
  await expect(await taskCheckbox(page, 'Stand-up')).not.toBeChecked();

  // From the 26th on it has another name, the 25th keeps the old one.
  await page.goto('/?day=2026-12-26');
  await page.getByRole('button', { name: /^Stand-up\s*09:00/ }).click();
  const repeat = page.getByRole('combobox', { name: 'Repeat', exact: true });
  await expect(repeat).toHaveCount(0);
  await button(page, 'This and later').click();
  await page.getByLabel('What to do').fill('Team call');
  await page.getByLabel('Days apart').selectOption('2');
  await button(page, 'Save').click();
  await page.goto('/planner?day=2026-12-28');
  await expect(page.getByText('Team call')).toHaveCount(4);
  await expect(page.getByText('Stand-up')).toHaveCount(0);
  await page.goto('/?day=2026-12-25');
  await expect(await taskCheckbox(page, 'Stand-up')).toBeVisible();

  // One is removed, then all from some day on.
  await page.goto('/?day=2026-12-28');
  const call = page.getByRole('button', { name: /^Team call\s*09:00/ });
  await call.click();
  await button(page, 'Delete').click();
  await expect(await taskCheckbox(page, 'Team call')).toHaveCount(0);
  await page.goto('/?day=2026-12-30');
  await call.click();
  await button(page, 'This and later').click();
  await button(page, 'Delete').click();
  await expect(await taskCheckbox(page, 'Team call')).toHaveCount(0);
  await page.goto('/?day=2027-01-01');
  await expect(await taskCheckbox(page, 'Team call')).toHaveCount(0);
  await page.goto('/?day=2026-12-26');
  await expect(await taskCheckbox(page, 'Team call')).toBeVisible();
});

test('repeat by weekdays in the task dialog', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await button(page, 'Add a task').click();
  await page.getByLabel('What to do').fill('Stretching');
  await page
    .getByRole('combobox', { name: 'Repeat', exact: true })
    .selectOption('week');
  const days = page.getByRole('group', { name: 'Repeat on' });
  await expect(days.getByRole('button', { name: 'Thu' })).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await days.getByRole('button', { name: 'Sat' }).click();
  await page.getByLabel('Repeat until').fill('2026-12-31');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Add').click();
  await page.goto('/planner');
  await expect(page.getByText('Stretching')).toHaveCount(2);
  await page.goto('/planner?day=2026-12-28');
  await expect(page.getByText('Stretching')).toHaveCount(1);
});

test('own columns of a project and lanes', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/work?project=p1');
  await button(page, 'Edit columns: Café website').click();
  await button(page, 'Add a column').click();
  await page.getByLabel('Column 3', { exact: true }).fill('In review');
  await page.getByLabel('Column 1', { exact: true }).fill('Backlog');
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Save').click();
  await expect(region(page, 'Backlog')).toContainText('Table booking form');

  const card = page.locator('[data-card=k2]').getByRole('button').first();
  await card.focus();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName('Table booking form, In progress');
  await expect(card).toBeFocused();
  const doing = region(page, 'In progress').getByRole('listitem');
  await expect(doing.first()).toContainText('Table booking');
  await page.keyboard.press('ArrowDown');
  await expect(doing.last()).toContainText('Table booking');
  await expect(card).toBeFocused();
  await page.keyboard.press('ArrowRight');
  await expect(card).toHaveAccessibleName('Table booking form, In review');
  await expect(card).toBeFocused();
  await page.reload();
  await expect(region(page, 'In review')).toContainText('Table booking');

  // On the common board it is in progress, in the lanes it is in its column.
  await page.getByLabel('Project', { exact: true }).selectOption('all');
  await expect(region(page, 'In progress')).toContainText('Table booking');
  await page.getByLabel('Project', { exact: true }).selectOption('lanes');
  await expect(region(page, 'Café website: In review')).toContainText(
    'Table booking',
  );
  await expect(region(page, 'No project: To do')).toContainText('Update my CV');
  expect(await noSideScroll(page)).toBe(true);

  // Without its column the card stays on the board.
  await button(page, 'Edit columns: Café website').click();
  await button(page, 'Remove: In review').click();
  await button(page, 'Save').click();
  await expect(region(page, 'Café website: In progress')).toContainText(
    'Table booking',
  );
});

test('a card moved to another lane changes its project', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'desktop only');
  await page.clock.setFixedTime(NOW);
  await page.goto('/work?lanes');
  const target = region(page, 'My planner: In progress');
  await page.locator('[data-card=k2]').dragTo(target);
  await expect(target).toContainText('Table booking form');
  await expect(target).toContainText('My planner');
});

test('the timer of a task and slots by the hour', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await showAllTasks(page);
  await button(page, 'Start the timer: Pick up a parcel').click();
  await page.clock.fastForward('45:00');
  await button(page, 'Stop the timer: Pick up a parcel').click();
  await expect(region(page, 'Timer running')).toHaveCount(0);

  await page.getByRole('button', { name: 'Pick up a parcel Personal' }).click();
  const spent = region(page, 'Tracked time');
  await expect(spent).toContainText('Thu, 24 December, 14:10–14:55');
  await expect(spent).toContainText('45 min');
  await button(page, 'Close').click();

  await page.goto('/work/time');
  await button(page, 'By hour').click();
  await page
    .getByRole('button', { name: 'Pick up a parcel, 24 December, 14:10–14:55' })
    .click();
  await page.getByLabel('End', { exact: true }).fill('15:30');
  await button(page, 'Save').click();
  await expect(
    page.getByRole('button', { name: /^Pick up a parcel, .*14:10–15:30$/ }),
  ).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
});
