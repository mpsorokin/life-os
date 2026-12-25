import {
  button,
  chooseColours,
  expect,
  heading,
  noSideScroll,
  openSettings,
  test,
  type Page,
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  // Late evening in Moscow: UTC is hours behind, but the day must be the local one.
  await page.clock.setFixedTime(new Date('2026-12-31T23:30:00+03:00'));
});

const nav = (page: Page) => page.getByRole('navigation', { name: 'Sections' });

test('Today shows the local day and turns weeks over the new year', async ({
  page,
}) => {
  await page.goto('/');
  await expect(heading(page, 'Good evening')).toBeVisible();
  await expect(page.getByText('Thursday, December')).toBeVisible();
  const today = page.getByRole('button', {
    name: 'Thursday, 31 December, today',
  });
  await expect(today).toHaveAttribute('aria-current', 'date');

  await page.getByRole('button', { name: 'Friday, 1 January' }).click();
  await expect(heading(page, 'Plan for the day')).toBeVisible();
  await expect(page).toHaveURL(/day=2027-01-01/);
  await page.reload();
  await expect(heading(page, 'Plan for the day')).toBeVisible();

  await page.getByRole('button', { name: 'Next week' }).press('Enter');
  await expect(page).toHaveURL(/day=2027-01-08/);
  await nav(page).getByRole('link', { name: 'Today' }).click();
  await expect(heading(page, 'Good evening')).toBeVisible();
});

test('a swipe turns the week', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  await page.goto('/');
  const week = page.getByRole('group', { name: 'Week' });
  await expect(week).toBeVisible();
  const swipe = (from: number, to: number) =>
    week.evaluate(
      (el, [x1, x2]) => {
        const fire = (type: string, x: number | undefined) => {
          const event = new Event(type, { bubbles: true, cancelable: true });
          const points = [{ clientX: x, clientY: 0 }];
          Object.assign(event, { touches: points, changedTouches: points });
          el.dispatchEvent(event);
        };
        fire('touchstart', x1);
        fire('touchend', x2);
      },
      [from, to],
    );
  await swipe(300, 100);
  await expect(page).toHaveURL(/day=2027-01-07/);
  await swipe(100, 300);
  await expect(heading(page, 'Good evening')).toBeVisible();
  await swipe(100, 120); // accidental finger movement
  await expect(heading(page, 'Good evening')).toBeVisible();
});

test('all sections open and fit the screen', async ({ page }) => {
  await page.goto('/');
  expect(await noSideScroll(page)).toBe(true);
  for (const [name, title] of [
    ['Planner', '28 December – 3 January'],
    ['Work', 'Board'],
    ['Goals', 'Goals for 2027'],
    ['Lifestyle', 'Habits'],
    ['Reading', 'Reading Library'],
  ] as const) {
    const link = nav(page).getByRole('link', { name, exact: true });
    await link.click();
    await expect(heading(page, title)).toBeVisible();
    await expect(link).toHaveAttribute('aria-current', 'page');
    expect(await noSideScroll(page)).toBe(true);
  }
  await page.goto('/no-such-page');
  await expect(heading(page, 'Good evening')).toBeVisible();
});

test('the colour survives a reload', async ({ page }) => {
  await page.goto('/');
  await chooseColours(page, 'Forest');
  await page.reload();
  await openSettings(page, 'Appearance');
  await expect(button(page, 'Forest')).toHaveAttribute('aria-pressed', 'true');
  await button(page, 'Cancel').click();
  const pine = 'rgb(47, 102, 85)';
  await expect(page.locator('.hero')).toHaveCSS('background-color', pine);
  await page.goto('/lifestyle/gym');
  await expect(page.locator('.gym-goal')).toHaveCSS('background-color', pine);
});

test('violet changes the whole palette, day and night', async ({ page }) => {
  const pageColor = () =>
    page.evaluate(() =>
      getComputedStyle(document.documentElement).getPropertyValue('--page'),
    );
  await page.goto('/');
  // Stored before the palettes were renamed
  await page.evaluate(() =>
    localStorage.setItem('planner:accent', JSON.stringify('violet')),
  );
  await page.reload();
  expect(await pageColor()).toBe('#f6f2fd');
  await button(page, 'My account').click();
  await page.getByRole('button', { name: 'Dark theme' }).click();
  expect(await pageColor()).toBe('#1c0a21');
  await page.reload();
  expect(await pageColor()).toBe('#1c0a21');
});

test('tap targets are at least 44px on a phone', async ({ page, isMobile }) => {
  test.skip(!isMobile, 'phone only');
  for (const path of [
    '/',
    '/planner',
    '/planner/month',
    '/planner/year',
    '/planner/inbox',
    '/planner/templates',
    '/work',
    '/work/projects',
    '/work/time',
    '/work/invoices',
    '/work/invoices/v1',
    '/lifestyle/habits',
    '/lifestyle/gym',
    '/lifestyle/weight',
    '/goals/roadmaps',
    '/goals',
    '/goals/g1',
    '/goals/g3',
    '/goals/milestones',
    '/goals/completed',
  ]) {
    await page.goto(path);
    await expect(page.locator('h1')).toBeVisible();
    const small = await page
      .locator('a, button, input:not([type=checkbox]), select')
      .evaluateAll((all) =>
        all
          .map((el) => ({ el, box: el.getBoundingClientRect() }))
          // Seven days on a 390px screen: a day is about 44px wide.
          .filter(({ box }) => box.width > 0) // hidden ones cannot be tapped
          .filter(({ box }) => box.height < 44 || box.width < 40)
          .map(
            ({ el, box }) =>
              `${el.outerHTML.slice(0, 80)} ${box.width}x${box.height}`,
          ),
      );
    expect(small, path).toEqual([]);
  }
});
