import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('после первого захода работает без сети', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Playwright умеет service worker только в Chromium',
  );
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);

  // Полная загрузка раздела, который с сетью не открывали
  await page.goto('/tree');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Дерево' }),
  ).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.hero')).toBeVisible();
  const fonts = await page.evaluate(async () => {
    await document.fonts.ready;
    return ['16px "Onest Variable"', '600 24px Caveat'].map((font) =>
      document.fonts.check(font, 'Пока'),
    );
  });
  expect(fonts).toEqual([true, true]);
});
