import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  test,
} from './fixtures.ts';

test('plan views keep the day and fit the screen', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/planner?day=2027-02-03');
  const views = page.getByRole('navigation', { name: 'Planner view' });
  for (const [name, title] of [
    ['Hours', '1–7 February'],
    ['Month', 'February 2027'],
    ['Year', '2027'],
    ['Days', '1–7 February'],
  ] as const) {
    await views.getByRole('link', { name }).click();
    await expect(heading(page, title)).toBeVisible();
    expect(await noSideScroll(page)).toBe(true);
  }
  await page.goto('/planner/nonsense');
  await expect(page).toHaveURL(/\/planner$/);
});

test('goal: a step goes to the plan and is completed with its task', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/');
  await page.getByRole('link', { name: 'Goals' }).click();
  await button(page, 'New goal').click();
  await page.getByLabel('What I want').fill('Learn Spanish');
  await page.keyboard.press('Enter');
  const goal = page.getByRole('region', { name: 'Learn Spanish' });
  await goal.getByLabel(/^New step/).fill('Take the first lesson');
  await page.keyboard.press('Enter');
  await goal.getByLabel('Month: Take the first lesson').selectOption('January');
  expect(await noSideScroll(page)).toBe(true);

  await button(page, 'Plan: Take the first lesson').click();
  await button(page, 'Add').click();
  await expect(goal.getByText('Planned: Thu, 24 December')).toBeVisible();

  await page.getByRole('link', { name: 'Today' }).click();
  await page.getByRole('checkbox', { name: 'Take the first lesson' }).click();
  await page.goto('/goals');
  await expect(
    goal.getByRole('checkbox', { name: 'Take the first lesson' }),
  ).toBeChecked();
  await expect(goal.getByText('100%')).toBeVisible();

  await button(page, 'Edit: Learn Spanish').click();
  await button(page, 'Delete').click();
  await expect(goal).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(goal).toBeVisible();
});

test('focus goes on on other pages and after a reload', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await expect(page.getByText('25 min today')).toBeVisible();
  await button(page, 'Start focus').click();
  await page.clock.fastForward('05:00');
  await expect(page.getByRole('timer')).toHaveText('20:00');

  await button(page, 'Pause').click();
  await page.clock.fastForward('10:00');
  await page.reload();
  await expect(page.getByRole('timer')).toHaveText('20:00');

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
