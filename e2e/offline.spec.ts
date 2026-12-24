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

test('манифест: все картинки и разделы на месте', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const url = new URL(href ?? '', page.url());
  const manifest = (await (await page.request.get(url.href)).json()) as {
    id?: string;
    icons: { src: string }[];
    screenshots: { src: string }[];
    shortcuts: { url: string; icons: { src: string }[] }[];
  };
  // Общий для домена id склеил бы планер с другими приложениями на github.io
  expect(manifest.id).toBeUndefined();
  const images = [
    ...manifest.icons,
    ...manifest.screenshots,
    ...manifest.shortcuts.flatMap((shortcut) => shortcut.icons),
  ];
  for (const { src } of images) {
    const response = await page.request.get(new URL(src, url).href);
    expect(response.headers()['content-type'], src).toMatch(/^image\//);
  }
  for (const shortcut of manifest.shortcuts) {
    await page.goto(new URL(shortcut.url, url).href);
    await expect(page).toHaveURL(new RegExp(`/${shortcut.url}$`));
    await expect(page.locator('h1')).toBeVisible();
  }
});
