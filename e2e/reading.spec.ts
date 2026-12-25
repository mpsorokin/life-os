import {
  button,
  expect,
  heading,
  noSideScroll,
  region,
  test,
} from './fixtures.ts';

test('browse metadata before loading a single document', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (req) => {
    if (req.url().endsWith('.md')) requests.push(req.url());
  });
  await page.goto('/reading');
  await expect(heading(page, 'Reading Library')).toBeVisible();
  await button(page, 'List').click();
  await page.getByRole('searchbox').fill('Thailand');
  const filters = button(page, 'Filters');
  if (await filters.isVisible()) await filters.click();
  await page.getByLabel('Languages', { exact: true }).selectOption('fr');
  await page.getByLabel('Levels', { exact: true }).selectOption('B1');
  await page.getByLabel('Statuses', { exact: true }).selectOption('Unread');
  await page.getByRole('button', { name: /^Stories / }).click();
  await page.getByLabel('Sort documents').selectOption('short');
  const results = region(page, 'Documents');
  await expect(results.getByRole('article')).toHaveCount(1);
  await button(page, 'Favorite Deux semaines à Phuket').click();
  await button(page, 'Favorites').click();
  expect(requests).toEqual([]);
  await results.getByRole('link').click();
  await expect(heading(page, 'Deux semaines à Phuket')).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain('/library/french/stories/phuket.md');
  await page.getByRole('link', { name: 'Back to library' }).first().click();
  await expect(page.getByText('No matching documents')).toBeVisible();
  await button(page, 'Clear filters').click();
  await expect(region(page, 'Continue reading')).toContainText(
    'Deux semaines à Phuket',
  );
  await expect(button(page, 'List')).toHaveAttribute('aria-pressed', 'true');
  expect(await noSideScroll(page)).toBe(true);
});

test('read, navigate, save progress, restore and reset', async ({ page }) => {
  await page.goto('/reading/transaction-isolation');
  await expect(page.getByRole('table')).toBeVisible();
  await expect(page.locator('pre code').first()).toContainText('CREATE TABLE');
  await button(page, 'Reader settings').click();
  await button(page, 'Night').click();
  await button(page, 'Onest').click();
  await button(page, 'Done').click();
  await button(page, 'Table of contents').click();
  await button(page, 'Set up a small example').click();
  const progress = page.getByRole('progressbar', {
    name: 'Reading progress',
    includeHidden: true,
  });
  await expect
    .poll(async () => Number(await progress.getAttribute('value')))
    .toBeGreaterThan(0);
  await button(page, 'Bookmarks').click();
  await button(page, /^Bookmark this position/).click();
  await button(page, 'Close').click();
  await button(page, 'Focus').click();
  await expect(page.getByRole('navigation', { name: 'Sections' })).toBeHidden();
  await button(page, 'Exit focus').click();
  await page.reload();
  await expect(page.getByRole('article')).toHaveAttribute(
    'data-paper',
    'Night',
  );
  await expect
    .poll(async () => Number(await progress.getAttribute('value')))
    .toBeGreaterThan(0);
  await button(page, 'Bookmarks').click();
  await expect(button(page, 'Remove bookmark 1')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: /% ·/ }).click();
  await button(page, 'Mark as completed').click();
  await expect(button(page, 'Read again')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Read again')).toBeVisible();
  await button(page, 'Mark as unread').click();
  await expect(
    page.getByRole('article').filter({ hasText: 'Transaction Isolation' }),
  ).toContainText('Unread');
  expect(await noSideScroll(page)).toBe(true);
});

test('the cache survives a reload when library requests fail', async ({
  page,
}) => {
  await page.goto('/reading/le-quai');
  await expect(heading(page, 'Le journal du quai')).toBeVisible();
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (input, init) =>
      String(input).includes('/library/')
        ? Promise.reject(new TypeError('Offline'))
        : original(input, init);
  });
  await page.reload();
  await expect(heading(page, 'Le journal du quai')).toBeVisible();
  await expect(page.getByText(/Showing a saved copy/).first()).toBeVisible();
  await page.goto('/reading/quiet-sunday');
  await expect(button(page, 'Try again')).toBeVisible();
  await page.goto('/reading/unknown-id');
  await expect(heading(page, 'Document not found')).toBeVisible();
});

test('empty index, retry and safe rendering', async ({ page }) => {
  await page.route('**/library/manifest.json', (route) =>
    route.fulfill({ json: [{}] }),
  );
  await page.goto('/reading');
  await expect(button(page, 'Try again')).toBeVisible();
  await page.route('**/library/manifest.json', (route) =>
    route.fulfill({ json: [] }),
  );
  await button(page, 'Try again').click();
  await expect(page.getByText('Your library is empty')).toBeVisible();
  await page.unroute('**/library/manifest.json');
  await page.reload();
  await page.route('**/general/quiet-sunday.md', (route) =>
    route.fulfill({
      body: '---\nid: quiet-sunday\n---\n## Hello\n\n<script>alert(1)</script>\n\n[Bad](javascript:alert(1))\n\n![Example](./photo.png)',
    }),
  );
  await page.route('**/general/photo.png', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
    }),
  );
  await page.getByRole('link', { name: /A quiet Sunday/ }).click();
  await expect(page.getByRole('img', { name: 'Example' })).toHaveAttribute(
    'src',
    /library\/general\/photo.png$/,
  );
  await expect(
    page.locator('article script,article a[href^="javascript:"]'),
  ).toHaveCount(0);
});
