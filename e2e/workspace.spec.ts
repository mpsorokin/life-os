import { button, expect, noSideScroll, NOW, region, test } from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

test('the schedule can switch views without duplicating the day line', async ({
  page,
}) => {
  await page.goto('/');
  const line = region(page, 'Day line');
  await expect(line).toHaveCount(1);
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
  await expect(line).toHaveCount(1);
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
  const menu = button(page, 'Toggle workspace');
  await menu.click();
  await expect(menu).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Switch theme').click();
  await menu.click();
  await expect(menu).toHaveAttribute('aria-pressed', 'false');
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
