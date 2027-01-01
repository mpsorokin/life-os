import {
  button,
  expect,
  expectPlanFor,
  heading,
  noSideScroll,
  NOW,
  openSettings,
  region,
  storedPlan,
  taskCheckbox,
  test,
  type Page,
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const save = async (page: Page) => {
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
};
const stored = (page: Page, key: string) =>
  page.evaluate((k) => localStorage.getItem(`planner:${k}`), key);
const looks = (page: Page) =>
  page.evaluate(() => JSON.stringify(document.documentElement.dataset));

test('a profile: name, picture, location and a line on Today', async ({
  page,
}) => {
  await page.goto('/');
  await openSettings(page, 'My profile');
  await page.getByLabel('Name', { exact: true }).fill('  Alex Morgan ');
  await page.getByLabel('Location').fill('Bucharest');
  await page.getByLabel(/^A line for yourself/).fill('Slow is smooth');
  await page.getByLabel('Profile picture').setInputFiles({
    name: 'me.svg.png',
    mimeType: 'image/png',
    buffer: Buffer.from('not a picture'),
  });
  await expect(page.getByRole('alert')).toContainText('does not open');
  await page
    .getByLabel('Profile picture')
    .setInputFiles('public/screenshots/today-narrow.jpg');
  await expect(button(page, 'Remove')).toBeVisible();
  await expect(page.getByRole('alert')).toHaveCount(0);
  await save(page);

  await page.reload();
  await expect(heading(page, 'Good afternoon, Alex Morgan')).toBeVisible();
  await expect(
    page.getByRole('main').getByText('Bucharest', { exact: true }),
  ).toBeVisible();
  await expect(page.getByText('Slow is smooth')).toBeVisible();
  const avatar = button(page, 'My account').locator('img');
  await expect(avatar).toHaveAttribute('src', /^data:image\/jpeg/);
  expect((await stored(page, 'profile'))?.length).toBeLessThan(30_000);

  await openSettings(page, 'My profile');
  await button(page, 'Remove').click();
  await save(page);
  await expect(button(page, 'My account')).toHaveText('AM');
});

test('Cancel and Escape leave everything as it was', async ({ page }) => {
  await page.goto('/');
  const before = await looks(page);
  await openSettings(page, 'Appearance');
  await button(page, 'Sakura').click();
  await button(page, 'Dark').click();
  await button(page, 'Compact').click();
  await expect(
    page.getByRole('img', { name: 'Preview: Sakura, dark' }),
  ).toBeVisible();
  expect(await looks(page)).toBe(before);
  await button(page, 'Cancel').click();
  expect(await looks(page)).toBe(before);

  await openSettings(page, 'Appearance');
  await button(page, 'Ocean').click();
  await page.keyboard.press('Escape');
  await expect(page.getByRole('dialog')).toHaveCount(0);
  await expect(button(page, 'My account')).toBeFocused();
  expect(await looks(page)).toBe(before);
  expect(await stored(page, 'accent')).toBeNull();
});

test('the appearance preview uses the chosen landscape without changing Today', async ({
  page,
}) => {
  await page.emulateMedia({ colorScheme: 'light' });
  await page.goto('/');
  const hero = page.locator('.hero.landscape');
  const preview = page.locator('.look-preview');
  const light = await hero.evaluate(
    (el) => getComputedStyle(el).backgroundImage,
  );
  await openSettings(page, 'Appearance');
  await button(page, 'Dark').click();
  const night = await preview.evaluate(
    (el) => getComputedStyle(el).backgroundImage,
  );
  expect(night).toContain('url(');
  expect(night).not.toEqual(light);
  await expect(hero).toHaveCSS('background-image', light);
  await save(page);
  await expect(hero).toHaveCSS('background-image', night);
  await openSettings(page, 'Appearance');
  await button(page, 'Light').click();
  await expect(preview).toHaveCSS('color-scheme', 'light');
  await expect(preview).not.toHaveCSS('background-image', night);
  await button(page, 'Cancel').click();
  await expect(hero).toHaveCSS('background-image', night);
});

test('a reset touches neither the tasks nor the profile', async ({ page }) => {
  await page.goto('/');
  await (await taskCheckbox(page, 'Pick up a parcel')).click();
  await openSettings(page, 'My profile');
  await page.getByLabel('Name', { exact: true }).fill('Alex');
  await save(page);
  const before = await looks(page);
  const data = await storedPlan(page);

  await openSettings(page, 'Appearance');
  await button(page, 'Graphite').click();
  await button(page, 'Largest').click();
  await button(page, 'Sharp').click();
  await page.getByLabel('Handwritten notes').uncheck();
  await save(page);
  expect(await looks(page)).not.toBe(before);
  expect(await noSideScroll(page)).toBe(true);

  await openSettings(page, 'Appearance');
  await button(page, 'Reset the appearance').click();
  await save(page);
  expect(await looks(page)).toBe(before);
  expect(await storedPlan(page)).toBe(data);
  await expect(heading(page, 'Good afternoon, Alex')).toBeVisible();
});

test('every page fits the phone with the largest text', async ({ page }) => {
  await page.goto('/');
  await openSettings(page, 'Appearance');
  await button(page, 'Largest').click();
  await button(page, 'Spacious').click();
  await save(page);
  for (const path of ['/', '/planner/hours', '/gym', '/goals/g1']) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    expect(await noSideScroll(page), path).toBe(true);
  }
});

test('all sections leave room for quick add at the largest text size', async ({
  page,
  isMobile,
}) => {
  test.skip(isMobile, 'desktop header');
  await page.goto('/gym');
  await openSettings(page, 'Appearance');
  await button(page, 'Largest').click();
  await save(page);
  for (const width of [1001, 1160, 1161, 1300, 1301, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const box = await page.getByLabel('Quick add a task').boundingBox();
    expect(box?.width, String(width)).toBeGreaterThanOrEqual(100);
    expect(await noSideScroll(page), String(width)).toBe(true);
  }
});

test('the currency is for new projects only', async ({ page }) => {
  await page.goto('/work/invoices/v1');
  const sheet = page.getByRole('article');
  await expect(sheet).toContainText('$');
  const before = await sheet.innerText();
  await openSettings(page, 'My profile');
  await button(page, 'EUR').click();
  await save(page);
  expect(await sheet.innerText()).toBe(before);

  await page.goto('/work/projects');
  await button(page, 'New project').click();
  await expect(page.getByLabel('Currency')).toHaveValue('EUR');
});

test('the 12-hour clock and the month first', async ({ page }) => {
  await page.goto('/');
  await openSettings(page, 'My profile');
  await button(page, '7:00 PM').click();
  await button(page, 'December 24').click();
  await save(page);
  await button(page, 'Timeline').click();
  if (await button(page, 'Drag & resize').isVisible())
    await button(page, 'Drag & resize').click();
  const line = region(page, 'Day line');
  await expect(line).toContainText('9 AM');
  await expect(
    line.getByRole('button', { name: /upper body, 7:00 PM–8:15 PM$/ }),
  ).toBeVisible();
  await page.getByLabel('Quick add a task').fill('Dentist tomorrow 4:30pm');
  await expectPlanFor(page, 'Fri, December 25, 4:30 PM');
});

test('another time zone moves the day, not the entries', async ({ page }) => {
  await page.goto('/');
  // The example follows today until something in it is changed.
  await (await taskCheckbox(page, 'Pick up a parcel')).click();
  await openSettings(page, 'My profile');
  await page.getByLabel(/^Time zone/).selectOption('Pacific/Auckland');
  // 14:10 in Moscow is 00:10 of the next day in Auckland.
  await expect(page.getByText(/It is 00:10 there/)).toContainText(
    'A meeting at 19:00 is at 09:00 by the clock of this device.',
  );
  await page.getByLabel(/^Time zone/).selectOption('Europe/Bucharest');
  await expect(page.getByText(/It is 13:10 there/)).toBeVisible();
  await page.getByLabel(/^Time zone/).selectOption('Pacific/Auckland');
  await save(page);
  await expect(heading(page, 'Today')).toBeVisible();
  await expect(page.locator('.hero-day[aria-current]')).toHaveAccessibleName(
    /Friday, 25 December/,
  );
  await page.goto('/?day=2026-12-24');
  await button(page, 'Timeline').click();
  if (await button(page, 'Drag & resize').isVisible())
    await button(page, 'Drag & resize').click();
  await expect(
    page.getByRole('button', { name: /upper body, 19:00–20:15$/ }),
  ).toBeVisible();
});

test('the calendar: view, hours, weekends and the new task', async ({
  page,
}) => {
  await page.goto('/planner/hours');
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
  await openSettings(page, 'Calendar');
  await button(page, 'Hours').click();
  await page.getByLabel('Show hours from').selectOption('9:00');
  await page.getByLabel('A new task takes').selectOption('30 min');
  await page.getByLabel('Weekends without plans').uncheck();
  await page.getByLabel('Week numbers').check();
  await page.getByLabel('Working hours').check();
  await page.getByLabel('Work from').fill('20:00');
  await expect(page.getByRole('alert')).toContainText('end after it starts');
  await expect(button(page, 'Save')).toBeDisabled();
  await page.getByLabel('Work from').fill('11:00');
  await save(page);

  await page.goto('/');
  await page.getByRole('link', { name: 'Planner' }).click();
  await expect(page).toHaveURL(/\/planner\/hours$/);
  await expect(page.getByText(/^Week 52: /)).toBeVisible();
  const grid = region(page, 'Week by the hour');
  await expect(grid.getByText('9:00', { exact: true })).toBeVisible();
  await expect(grid.getByText('8:00', { exact: true })).toHaveCount(0);
  await expect(grid.locator('.hours-head')).toHaveCount(5);
  await expect(grid.locator('.hours-off').first()).toBeAttached();

  // A plan brings its weekend day back, with the length from the settings.
  await page.getByLabel('Quick add a task').fill('Market sat 10:00');
  await page.keyboard.press('Enter');
  await expect(grid.locator('.hours-head')).toHaveCount(6);
  await expect(
    grid.getByRole('button', { name: 'Market, 26 December, 10:00–10:30' }),
  ).toBeAttached();
  await page.getByRole('link', { name: 'Month' }).click();
  await expect(page.locator('.plan-month > small')).toHaveCount(6);
  await expect(page.getByTitle('Week 52')).toHaveText('W52');
});

test('new focus lengths leave the running session alone, then a break', async ({
  page,
}) => {
  await page.clock.install({ time: NOW });
  await page.goto('/');
  await button(page, 'Start focus').click();
  await page.clock.fastForward('05:00');
  await openSettings(page, 'Focus');
  await page.getByLabel('Short session, minutes').fill('');
  await expect(page.getByRole('alert')).toBeVisible();
  await page.getByLabel('Short session, minutes').fill('15');
  await page.getByRole('group').getByText('5 min', { exact: true }).click();
  await save(page);
  // The clock goes on during the clicks. The new length would leave 10 minutes.
  await expect(page.getByRole('timer')).toHaveText(/^(20:00|19:[3-5]\d)$/);

  await page.clock.fastForward('20:01');
  await expect(page.getByRole('status')).toContainText('25 min recorded');
  await expect(page.getByRole('heading', { name: 'Break' })).toBeVisible();
  await expect(page.getByRole('timer')).toHaveText(/^(5:00|4:[3-5]\d)$/);
  await page.clock.fastForward('05:00');
  await expect(page.getByRole('status')).toContainText('The break is over');
  await expect(page.getByRole('timer')).toHaveText('15:00');
  await expect(page.getByText('50 min today')).toBeVisible();
});

test('the settings by keyboard, and big enough for a finger', async ({
  page,
  isMobile,
}) => {
  await page.goto('/');
  await button(page, 'My account').focus();
  await page.keyboard.press('Enter');
  await button(page, 'Settings').press('Enter');
  const nav = page.getByRole('navigation', { name: 'Settings' });
  for (const section of [
    'My profile',
    'Appearance',
    'Calendar',
    'Focus',
    'Data and backup',
    'Keyboard shortcuts',
    'About Life OS',
  ]) {
    await nav.getByRole('button', { name: section }).press('Enter');
    const title = page.getByRole('heading', { name: section, level: 3 });
    await expect(title).toBeVisible();
    const small = await page
      .getByRole('dialog')
      .locator('button, input:not([type=checkbox]), select')
      .evaluateAll((all) =>
        all
          .map((el) => ({ el, box: el.getBoundingClientRect() }))
          .filter(({ box }) => box.width > 0)
          .filter(({ box }) => box.height < 44 || box.width < 40)
          .map(({ el }) => el.outerHTML.slice(0, 80)),
      );
    expect(small, section).toEqual([]);
    const wide = await page
      .locator('.settings > section')
      .evaluate((el) => el.scrollWidth > el.clientWidth);
    expect(wide, section).toBe(false);
    if (!isMobile) continue;
    await expect(title).toBeFocused();
    await button(page, 'Back').press('Enter');
    await expect(nav.getByRole('button', { name: section })).toBeFocused();
  }
  await page.keyboard.press('Escape');
  await expect(button(page, 'My account')).toBeFocused();
});

test('a picture that opens slowly takes nothing back', async ({ page }) => {
  await page.goto('/');
  // Pictures open when the test says so, in the order it says.
  await page.evaluate(() => {
    const open = window.createImageBitmap.bind(window);
    const waiting: (() => void)[] = [];
    Object.assign(window, {
      waiting,
      createImageBitmap: async (file: Blob) => {
        await new Promise<void>((resolve) => waiting.push(resolve));
        return open(file);
      },
    });
  });
  const finish = (index: number) =>
    page.evaluate(
      (i) => (window as unknown as { waiting: (() => void)[] }).waiting[i]?.(),
      index,
    );
  const pick = (name: string) =>
    page
      .getByLabel('Profile picture')
      .setInputFiles(`public/screenshots/${name}.jpg`);
  const opening = page.getByText('Opening the picture');
  const picture = page.getByRole('dialog').locator('.photo img');

  await openSettings(page, 'My profile');
  const name = page.getByLabel('Name', { exact: true });
  await name.fill('Before');
  await pick('today-narrow');
  await expect(opening).toBeVisible();
  await expect(button(page, 'Save')).toBeDisabled();
  await name.fill('After');
  await finish(0);
  await expect(picture).toBeVisible();
  await expect(name).toHaveValue('After');
  await expect(button(page, 'Save')).toBeEnabled();

  // The last choice wins, whichever opens first.
  await pick('planner-narrow');
  await pick('roadmaps-narrow');
  await finish(2);
  await expect(opening).toHaveCount(0);
  const src = await picture.getAttribute('src');
  await finish(1);
  await page.waitForTimeout(300);
  await expect(picture).toHaveAttribute('src', src ?? '');

  await pick('planner-narrow');
  await button(page, 'Remove').click();
  await expect(opening).toHaveCount(0);
  await finish(3);
  await page.waitForTimeout(300);
  await expect(picture).toHaveCount(0);
  await save(page);
  await expect(button(page, 'My account')).toHaveText('A');
});
