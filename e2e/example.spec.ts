import { expect, test, type Page } from '@playwright/test';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(new Date('2026-12-24T14:10:00+03:00'));
});

const theme = (page: Page) =>
  page.evaluate(() => document.documentElement.dataset.theme);

test('пример подписан, отметки сохраняются', async ({ page }) => {
  await page.goto('/');
  await expect(page.getByText('Это пример, данные вымышлены.')).toBeVisible();
  await expect(page.getByText('Осталось 4 дела. По одному.')).toBeVisible();
  await expect(page.getByText('24%')).toBeVisible();

  await page.getByRole('checkbox', { name: 'Забрать посылку' }).click();
  await page.getByRole('button', { name: 'Готово' }).click(); // the main task
  await page.getByRole('button', { name: 'Вода: больше' }).click();
  await page.reload();
  await expect(page.getByText('Осталось 2 дела. По одному.')).toBeVisible();
  await expect(page.getByText('4 из 8 стаканов')).toBeVisible();
  await expect(
    page.getByRole('checkbox', { name: 'Забрать посылку' }),
  ).toBeChecked();
});

test('пример можно убрать и вернуть', async ({ page }) => {
  await page.goto('/');
  await page.getByRole('button', { name: 'Начать с чистого' }).click();
  await expect(page.getByText('Это пример')).toHaveCount(0);
  await expect(page.getByText('Повторить замыкания и this')).toHaveCount(0);
  await expect(page.getByText('0 из 8 стаканов')).toBeVisible();
  await page.getByRole('button', { name: 'Вернуть' }).click();
  await expect(page.getByText('Осталось 4 дела. По одному.')).toBeVisible();
});

test('тема идёт за системой, пока её не выбрали вручную', async ({ page }) => {
  await page.emulateMedia({ colorScheme: 'dark' });
  await page.goto('/');
  const button = page.getByRole('button', { name: 'Тёмная тема' });
  await expect(button).toHaveAttribute('aria-pressed', 'true');
  expect(await theme(page)).toBe('dark');

  await button.click();
  expect(await theme(page)).toBe('light');
  await page.reload();
  expect(await theme(page)).toBe('light');

  await button.click(); // follows the system again
  await page.emulateMedia({ colorScheme: 'light' });
  await expect(button).toHaveAttribute('aria-pressed', 'false');
  expect(await theme(page)).toBe('light');
});
