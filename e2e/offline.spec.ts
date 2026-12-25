import { expect, test } from '@playwright/test';

test.use({ serviceWorkers: 'allow' });

test('works offline after the first visit', async ({
  page,
  context,
  browserName,
}) => {
  test.skip(
    browserName !== 'chromium',
    'Playwright supports service workers only in Chromium',
  );
  await page.goto('/');
  await page.evaluate(() => navigator.serviceWorker.ready);
  await page.waitForFunction(() => navigator.serviceWorker.controller !== null);
  await context.setOffline(true);

  // Full load of a section never opened while online
  await page.goto('/tree');
  await expect(
    page.getByRole('heading', { level: 1, name: 'Tree' }),
  ).toBeVisible();
  await page.goto('/');
  await expect(page.locator('.hero')).toBeVisible();
  const fonts = await page.evaluate(async () => {
    // Both alphabets: the interface is in English, the user's own text in any.
    const loaded = await Promise.all(
      ['16px "Onest Variable"', '600 24px Caveat'].map((font) =>
        document.fonts.load(font, 'Plan Пока'),
      ),
    );
    return loaded.map((files) => files.length);
  });
  expect(fonts).toEqual([2, 2]);
});

test('manifest: all images and sections are in place', async ({ page }) => {
  await page.goto('/');
  const href = await page.locator('link[rel=manifest]').getAttribute('href');
  const url = new URL(href ?? '', page.url());
  const manifest = (await (await page.request.get(url.href)).json()) as {
    id?: string;
    icons: { src: string }[];
    screenshots: { src: string }[];
    shortcuts: { url: string; icons: { src: string }[] }[];
  };
  // A domain-wide id would merge the planner with other apps on github.io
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
