import {
  button,
  chooseColours,
  expect,
  heading,
  noSideScroll,
  NOW,
  region,
  test,
} from './fixtures.ts';

test.use({ contextOptions: { reducedMotion: 'reduce' } });

test('board: the mouse moves a card to the right place', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'desktop only');
  await page.clock.setFixedTime(NOW);
  // Both cards have to be on the screen at once.
  await page.setViewportSize({ width: 1440, height: 1400 });
  await page.goto('/work');
  const card = page.locator('[data-card=k2]');
  await card.scrollIntoViewIfNeeded();
  const from = await card.boundingBox();
  const to = await page.locator('[data-card=k1]').boundingBox();
  if (!from || !to) throw new Error('not on the screen');
  await page.mouse.move(from.x + 90, from.y + 25);
  await page.mouse.down();
  await page.mouse.move(to.x + 60, to.y + 200, { steps: 5 });
  await page.mouse.move(to.x + 60, to.y + 8, { steps: 5 });
  await page.mouse.up();
  await expect(
    region(page, 'In progress').getByRole('listitem').first(),
  ).toContainText('Table booking form');
  await expect(page.getByRole('dialog')).toHaveCount(0);

  await card.dragTo(region(page, 'Done'));
  await page.reload();
  await expect(
    region(page, 'Done').getByText('Table booking form'),
  ).toBeVisible();
});

test('board: arrows move a card, the focus follows it', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/work?project=p1');
  await expect(heading(page, 'Café website')).toBeVisible();
  // Two tasks and the nearest call of a weekly one
  await expect(page.locator('[data-card]')).toHaveCount(3);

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
  await expect(card).toHaveAccessibleName('Table booking form, Done');
});

test('a new project, a task in it and tracked time', async ({ page }) => {
  await page.clock.install({ time: NOW });
  await page.goto('/work/projects');
  await button(page, 'New project').click();
  await page.getByLabel('Name', { exact: true }).fill('Landing page');
  await page.getByLabel('Hourly rate').fill('12,50');
  await page.getByLabel('Currency').selectOption('EUR');
  await button(page, 'Add').click();
  const project = region(page, 'Landing page');
  await expect(project).toContainText(/€12\.50 per hour/);
  expect(await noSideScroll(page)).toBe(true);

  await project.getByRole('link', { name: 'Board' }).click();
  await button(page, 'Add to “To do”').click();
  await page.getByLabel('What to do').fill('First screen');
  await page.keyboard.press('Enter');
  await button(page, 'Start the timer: First screen').click();

  // The timer goes on on every page and after a reload.
  const timer = region(page, 'Timer running');
  await page.clock.fastForward('30:00');
  await page.getByRole('link', { name: 'Lifestyle' }).click();
  await expect(timer).toContainText('First screen');
  await page.reload();
  await page.clock.fastForward('30:00');
  await expect(timer.getByRole('timer')).toHaveText(/^1:00:0\d$/);
  await timer.getByRole('button', { name: 'Stop' }).click();
  await expect(timer).toHaveCount(0);

  await page.goto('/work/time');
  await expect(region(page, 'Entries')).toContainText('First screen');
  await expect(region(page, 'By project')).toContainText(/€12\.50/);
});

test('an invoice from tracked time: editing, printing, removal', async ({
  page,
}) => {
  await page.clock.setFixedTime(NOW);
  await page.addInitScript(() => {
    window.print = () => {
      document.documentElement.dataset.printed = document.title;
      window.dispatchEvent(new Event('afterprint'));
    };
  });
  await page.goto('/work/invoices');
  await button(page, /Invoice for “Café website”/).click();
  await expect(heading(page, 'Invoice 2026-002')).toBeVisible();
  const sheet = page.getByRole('article');
  await expect(sheet).toContainText(/Total \$220/);
  await page.getByLabel('Line 1: quantity').fill('4,5');
  await page.getByLabel(/^To/).fill('Morning Ltd');
  await expect(sheet).toContainText(/Total \$240/);
  await expect(sheet).toContainText('Morning Ltd');
  expect(await noSideScroll(page)).toBe(true);

  const title = await page.title();
  await button(page, 'Print or PDF').click();
  await expect(page.locator('html')).toHaveAttribute(
    'data-printed',
    'Invoice 2026-002',
  );
  expect(await page.title()).toBe(title);

  // Only the sheet gets on paper.
  await page.emulateMedia({ media: 'print' });
  await expect(sheet).toBeVisible();
  await expect(region(page, 'Invoice details')).toBeHidden();
  await expect(page.locator('.main-nav')).toBeHidden();
  await page.emulateMedia({ media: 'screen' });

  await page.goto('/work/invoices');
  await expect(page.getByText(/Awaiting payment: \$240/)).toBeVisible();
  await expect(button(page, /Invoice for/)).toHaveCount(0);
  await page.getByRole('link', { name: /2026-002/ }).click();
  await button(page, 'Delete the invoice').click();
  await expect(button(page, /Invoice for/)).toBeVisible();
  await button(page, 'Undo').click();
  await expect(page.getByRole('link', { name: /2026-002/ })).toBeVisible();
});

for (const accent of ['Terracotta', 'Lavender', 'Sakura'])
  test(`print is always light, even from the dark theme: ${accent}`, async ({
    page,
  }) => {
    await page.clock.setFixedTime(NOW);
    // Every colour that shows on paper, element by element
    const printed = async () => {
      await page.mouse.move(0, 0); // nothing is hovered
      await page.emulateMedia({ media: 'print' });
      const colours = await page.locator('.app').evaluate((app) =>
        [document.documentElement, document.body, ...app.querySelectorAll('*')]
          .filter((el) => el.checkVisibility())
          .map((el) => {
            const css = getComputedStyle(el);
            return [
              el.className,
              css.color,
              css.backgroundColor,
              css.backgroundImage,
              css.borderTopColor,
            ].join(' ');
          }),
      );
      await page.emulateMedia({ media: 'screen' });
      return colours;
    };
    const dark = button(page, 'Dark theme');
    await page.goto('/');
    // Terracotta is there from the start.
    if (accent !== 'Terracotta') await chooseColours(page, accent);
    for (const path of [
      '/',
      '/planner',
      '/planner/hours',
      '/planner/month',
      '/work',
      '/work/time',
      '/work/invoices/v1',
    ]) {
      await page.goto(path);
      await expect(page.locator('h1').first()).toBeVisible();
      const light = await printed();
      expect(light.length).toBeGreaterThan(20);
      await button(page, 'My account').click();
      await dark.click();
      await expect(dark).toHaveAttribute('aria-pressed', 'true');
      await button(page, 'Close').click();
      expect(await printed(), path).toEqual(light);
      await button(page, 'My account').click();
      await dark.click();
    }
  });

test('a time entry by hand over midnight', async ({ page }) => {
  await page.clock.setFixedTime(NOW);
  await page.goto('/work/time');
  await button(page, 'Add by hand').click();
  await page.getByLabel('What you did').fill('Night release');
  await page.getByLabel('Start', { exact: true }).fill('23:30');
  await page.getByLabel('End', { exact: true }).fill('00:15');
  await button(page, 'Add').click();
  const list = region(page, 'Entries');
  await expect(list).toContainText('Night release');
  await expect(list).toContainText('45 min');
  await button(page, /^Night release/).click();
  await button(page, 'Delete').click();
  await expect(list).not.toContainText('Night release');
});
