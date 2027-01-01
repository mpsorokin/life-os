import { button, expect, noSideScroll, NOW, region, test } from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

test('the schedule can switch views without duplicating the day line', async ({
  page,
}) => {
  await page.goto('/');
  const line = region(page, 'Day line');
  await expect(line).toHaveCount(0);
  await button(page, 'Timeline').click();
  await expect(button(page, 'Timeline')).toHaveAttribute(
    'aria-pressed',
    'true',
  );
  await expect(line).toHaveCount(1);
  await expect(
    page.locator('.agenda').getByRole('region', { name: 'Day line' }),
  ).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Agenda').click();
  await expect(button(page, 'Agenda')).toHaveAttribute('aria-pressed', 'true');
  await expect(line).toHaveCount(0);
  await expect(button(page, 'Add a task').first()).toBeVisible();
});

test('the inbox suggests a time for the selected task and the move is reversible', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the phone uses Find time');
  await page.goto('/');
  await page.getByRole('link', { name: 'Open Inbox' }).click();
  const inbox = region(page, 'Inbox');
  const panel = page.getByRole('complementary', { name: 'Suggested times' });
  const preview = button(page, 'Show times for Update my CV');
  await preview.click();
  await expect(
    panel.getByRole('heading', { name: 'Update my CV' }),
  ).toBeVisible();
  await panel.locator('.time-option').first().click();
  await expect(inbox.getByText('Update my CV')).toHaveCount(0);
  await button(page, 'Undo').click();
  await expect(preview).toBeVisible();
});

test('the account and theme are reachable from the desktop rail and toolbar', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'the rail is on desktop');
  await page.goto('/planner');
  const theme = button(page, 'Switch theme');
  const before = await theme.getAttribute('aria-pressed');
  await theme.click();
  await expect(theme).toHaveAttribute(
    'aria-pressed',
    before === 'true' ? 'false' : 'true',
  );
  await button(page, 'Show shortcuts').click();
  await expect(page.getByRole('dialog')).toBeVisible();
  await page.keyboard.press('Escape');
  await expect(button(page, 'Show shortcuts')).toBeFocused();
  await button(page, 'Open settings').click();
  await expect(page.getByRole('dialog')).toBeVisible();
});

test('the toolbar theme applies to the whole workspace and survives reload', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const toggle = button(page, 'Switch theme');
  const root = page.locator('html');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await page.goto('/planner');
  await page.reload();
  await expect(root).toHaveAttribute('data-theme', 'dark');
  await expect(toggle).toHaveAttribute('aria-pressed', 'true');
  await toggle.click();
  await expect(root).toHaveAttribute('data-theme', 'light');
  await expect(toggle).toHaveAttribute('aria-pressed', 'false');
});

test('reading can reveal the workspace and switch themes without leaving the document', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/reading/the-quiet-power-of-discipline');
  const options = page.locator('.reader-more summary');
  await options.click();
  const menu = button(page, 'Toggle workspace');
  await menu.click();
  await expect(page.locator('.reader')).toHaveAttribute(
    'data-workspace',
    'true',
  );
  await button(page, 'Switch theme').click();
  await options.click();
  await menu.click();
  await expect(page.locator('.reader')).toHaveAttribute(
    'data-workspace',
    'false',
  );
  await expect(page.locator('html')).toHaveAttribute('data-theme', 'dark');
  await expect(page.locator('article.reader-sheet')).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
});

test('both year layouts open the same day', async ({ page }) => {
  await page.goto('/planner/year?day=2026-12-24');
  const date = page.getByRole('link', { name: /^20 May/ });
  const destination = await date.getAttribute('href');
  if (!destination) throw Error('Missing day link');
  await button(page, 'Show dates').click();
  await expect(date).toHaveAttribute('href', destination);
  expect(await noSideScroll(page)).toBe(true);
  await button(page, 'Show heatmap').click();
  await expect(date).toHaveAttribute('href', destination);
});

test('the template preview follows the selected day', async ({ page }) => {
  await page.goto('/planner/templates');
  const previews = region(page, 'Templates of days').locator(
    '.template-example:visible',
  );
  await expect(previews).toHaveCount(1);
  await button(page, 'Interview preparation').click();
  await expect(previews).toHaveCount(1);
  await expect(previews).toContainText('Interview preparation');
  await button(page, 'Regular workday').click();
  await expect(previews).toContainText('Regular workday');
  expect(await noSideScroll(page)).toBe(true);
});

test('one task, independent timers and a schedule that retains the main task', async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 390, height: 844 });
  await page.clock.setFixedTime(new Date('2027-03-17T10:15:00+03:00'));
  await page.goto('/');
  const title = 'Solve 3 prefix sum problems';
  await expect(page.locator('.main-name')).toHaveText(title);
  await expect(
    page.locator('.agenda .task').filter({ hasText: title }),
  ).toHaveCount(0);
  const next = page.locator('.agenda .task').first();
  await expect(next).toContainText('Write a generic function');
  if (isMobile) {
    const bottom = await page.locator('.main-nav').boundingBox();
    const row = await next.boundingBox();
    expect((row?.y ?? Infinity) + (row?.height ?? 0)).toBeLessThanOrEqual(
      bottom?.y ?? 0,
    );
  }
  const tracking = region(page, 'Timer running');
  await button(page, /Start focus, 25 min: Solve 3/).click();
  await expect(tracking).toHaveCount(0);
  await button(page, /Start the timer: Solve 3/).click();
  await expect(tracking).toContainText('Tracking');
  await button(page, 'Pause focus session').click();
  await expect(tracking).toBeVisible();
  await tracking.getByRole('button', { name: 'Stop' }).click();
  await expect(button(page, 'Resume focus session')).toBeVisible();
  await button(page, 'Timeline').click();
  await expect(page.locator('.main-name')).toHaveCount(0);
  const line = region(page, 'Day line');
  if (isMobile) {
    await expect(line.getByRole('checkbox', { name: title })).toBeVisible();
    await expect(line.getByRole('heading', { name: 'No time' })).toBeVisible();
    await button(page, 'Drag & resize').click();
  }
  await expect(
    line.getByRole('button', { name: /^Solve 3 prefix sum problems, / }),
  ).toBeVisible();
  await button(page, 'Agenda').click();
  await button(page, 'Done').click();
  await expect(button(page, 'Reopen')).toBeVisible();
  await button(page, 'Reopen').click();
  await expect(page.locator('.agenda > .card-top')).toContainText('1 of 5');
});

test('return from a filtered board keeps the planner date and the project', async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 390, height: 844 });
  await page.goto('/planner?day=2026-12-23');
  const work = page.getByRole('link', { name: /^(Open )?Work$/ });
  await work.click();
  const project = page.getByRole('combobox', { name: 'Project', exact: true });
  await expect(project).toBeVisible();
  if (isMobile)
    expect((await page.locator('.board').boundingBox())?.y).toBeLessThan(320);
  await project.selectOption({ index: 2 });
  const selected = await project.inputValue();
  await page
    .getByRole('link', { name: /^(‹ )?Planner$/ })
    .first()
    .click();
  await expect(page).toHaveURL('/planner?day=2026-12-23');
  await work.click();
  await expect(project).toHaveValue(selected);
  await page.goBack();
  await expect(page).toHaveURL('/planner?day=2026-12-23');
});
