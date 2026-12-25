import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T14:10:00+03:00'));
});

const theme = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset.theme);

test('the example is labelled, marks are kept', async ({ page }) => {
  await page.goto('/');
  await expect(
    page.getByText('This is an example with made-up data.'),
  ).toBeVisible();
  await expect(page.getByText('4 tasks left. One at a time.')).toBeVisible();
  await expect(page.getByText('24%')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Pick up a parcel' }).click();
  await page.getByRole('button', { name: 'Done' }).click(); // the main task
  await page.getByRole('button', { name: 'Water: more' }).click();
  await page.reload();
  await expect(page.getByText('2 tasks left. One at a time.')).toBeVisible();
  await expect(page.getByText('4 of 8 glasses')).toBeVisible();
  await expect(
    page.getByRole('checkbox', { name: 'Pick up a parcel' }),
  ).toBeChecked();
});

test('the example can be removed and brought back', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Start fresh' }).click();
  await expect(page.getByText('This is an example')).toHaveCount(0);
  await expect(page.getByText('Review closures and this')).toHaveCount(0);
  await expect(page.getByText('0 of 8 glasses')).toBeVisible();
  await page.getByRole('button', { name: 'Undo' }).click();
  await expect(page.getByText('4 tasks left. One at a time.')).toBeVisible();
});

test('the theme follows the system until chosen by hand', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const profile = page.getByRole('button', { name: 'My account' });
  const button = page.getByRole('button', { name: 'Dark theme' });
  await profile.click();
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(await theme(page)).toBe('dark');

  await button.click();
  expect(await theme(page)).toBe('light');
  await page.reload();
  expect(await theme(page)).toBe('light');
  await profile.click();

  await button.click(); // follows the system again
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(await theme(page)).toBe('light');
});
