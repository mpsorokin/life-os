import {
  button,
  expect,
  heading,
  noSideScroll,
  region,
  test,
} from './fixtures.ts';

const PHUKET = 'Deux semaines sous le soleil de Phuket';
const MALTA = 'Malta in January: An Island Worth Discovering Beyond Summer';
const TICKET = 'Le billet dans le vieux livre';

test('library navigation and search stay put across collections and shelves', async ({
  page,
  isMobile,
}) => {
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/reading');
  const nav = page.getByRole('navigation', { name: 'Library', exact: true });
  const search = page.getByRole('searchbox');
  const grid = button(page, 'Grid');
  await expect(search).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  const controls = async () =>
    Promise.all([search.boundingBox(), button(page, 'Filters').boundingBox()]);
  const initial = await controls();
  const view = await grid.boundingBox();
  for (const name of [
    'Reading',
    'Favorites',
    'Completed',
    'Shelves',
    'Goal related',
    isMobile ? 'Library' : 'All books',
  ]) {
    const link = nav.getByRole('link', { name: new RegExp('^' + name) });
    await link.click();
    await expect(link).toHaveAttribute('aria-current', 'page');
    await expect.poll(controls).toEqual(initial);
    if (name === 'Shelves') {
      await region(page, 'Saved shelves').getByRole('link').first().click();
      await expect(button(page, 'Edit shelf')).toBeVisible();
      await expect.poll(controls).toEqual(initial);
      await page.getByRole('link', { name: 'Back to shelves' }).click();
      await expect(link).toHaveAttribute('aria-current', 'page');
    } else {
      await expect.poll(() => grid.boundingBox()).toEqual(view);
      await grid.click();
      await expect(grid).toHaveAttribute('aria-pressed', 'true');
      await button(page, 'List').click();
    }
    expect(await noSideScroll(page)).toBe(true);
  }
});

test('reader returns to the filtered course, with no second trip through the text on Back', async ({
  page,
}) => {
  await page.goto('/reading');
  const nav = page.getByRole('navigation', { name: 'Library', exact: true });
  const goal = nav.getByRole('link', { name: /^Goal related/ });
  await goal.click();
  await page.getByRole('searchbox').fill('Python');
  await button(page, 'Grid').click();
  const url = page.url();
  const first = region(page, 'Documents').getByRole('link').first();
  await first.click();
  await page
    .locator('article.reader-sheet a[href*="python-ai-module-1"]')
    .click();
  await expect(page).toHaveURL(/\/reading\/python-ai-module-1\?.*tab=goals/);
  const toolbar = page.getByRole('navigation', { name: 'Reader', exact: true });
  await toolbar.getByRole('link', { name: 'Back to library' }).click();
  await expect(page).toHaveURL(url);
  await expect(goal).toHaveAttribute('aria-current', 'page');
  await expect(page.getByRole('searchbox')).toHaveValue('Python');
  await expect(button(page, 'Grid')).toHaveAttribute('aria-pressed', 'true');
  await page.goBack();
  await expect(page).toHaveURL('/reading');
  await page.goto('/reading/python-ai-program');
  await toolbar.getByRole('link', { name: 'Back to library' }).click();
  await expect(page).toHaveURL('/reading?tab=goals');
  await page.goto('/reading/unknown-id?tab=goals&view=grid');
  await page.getByRole('link', { name: 'Back to library' }).click();
  await expect(page).toHaveURL('/reading?tab=goals&view=grid');
});

test('Focus and the reading controls keep the text and the toolbar in place', async ({
  page,
  isMobile,
}) => {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' }),
  );
  if (isMobile) await page.setViewportSize({ width: 320, height: 800 });
  await page.goto('/reading/malta-in-january');
  const text = page.locator('article.reader-sheet');
  const toolbar = page.getByRole('navigation', { name: 'Reader', exact: true });
  await expect(text).toBeVisible();
  await page.evaluate(() => document.fonts.ready);
  for (const y of [0, 1200]) {
    await page.evaluate((top) => window.scrollTo(0, top), y);
    await expect.poll(() => page.evaluate(() => scrollY)).toBe(y);
    const position = await text.boundingBox();
    const controls = await toolbar.boundingBox();
    const focus = await page.locator('.reader-more summary').boundingBox();
    await page.locator('.reader-more summary').click();
    await button(page, 'Focus').click();
    await expect
      .poll(() => button(page, 'Exit focus').boundingBox())
      .toEqual(focus);
    await expect.poll(() => toolbar.boundingBox()).toEqual(controls);
    await expect.poll(() => text.boundingBox()).toEqual(position);
    await page.keyboard.press('Escape');
    await expect(page.locator('.reader-more summary')).toBeVisible();
    await expect.poll(() => text.boundingBox()).toEqual(position);
  }
  await button(page, 'Reader settings').click();
  const settings = page.getByRole('group', { name: 'Appearance settings' });
  const initial = await settings.boundingBox();
  for (const tab of ['Paper', 'Fonts', 'Text', 'Layout', 'Styles']) {
    await settings.getByRole('button', { name: tab, exact: true }).click();
    await expect.poll(() => settings.boundingBox()).toEqual(initial);
  }
  await button(page, 'Done').click();
  expect(await noSideScroll(page)).toBe(true);
});

test('browse metadata before loading a single document', async ({ page }) => {
  const requests: string[] = [];
  page.on('request', (req) => {
    if (req.url().endsWith('.md')) requests.push(req.url());
  });
  await page.goto('/reading');
  await expect(heading(page, 'Reading Library')).toBeVisible();
  await button(page, 'List').click();
  await page.getByRole('searchbox').fill('Thailand');
  await button(page, 'Filters').click();
  const filters = page.getByRole('dialog', { name: 'Filters' });
  await filters.getByRole('button', { name: 'French', exact: true }).click();
  await filters.getByRole('button', { name: 'B1', exact: true }).click();
  await filters.getByRole('button', { name: 'B2', exact: true }).click();
  await filters.getByRole('button', { name: 'Unread', exact: true }).click();
  await filters.getByRole('button', { name: 'Stories', exact: true }).click();
  await filters.getByRole('button', { name: /^Show / }).click();
  await page.getByLabel('Sort documents').selectOption('short');
  const results = region(page, 'Documents');
  await expect(results.getByRole('article')).toHaveCount(1);
  await button(page, 'Favorite ' + PHUKET).click();
  await page.getByRole('link', { name: /^Favorites/ }).click();
  await expect(results.getByRole('article')).toHaveCount(1);
  // Opening marks it Reading, so Unread is what hides it on the way back.
  await button(page, 'Filters').click();
  await filters.getByRole('button', { name: 'Unread', exact: true }).click();
  await filters.getByRole('button', { name: /^Show / }).click();
  expect(requests).toEqual([]);
  await results.getByRole('link').click();
  await expect(heading(page, PHUKET)).toBeVisible();
  expect(requests).toHaveLength(1);
  expect(requests[0]).toContain(
    '/library/french/stories/deux-semaines-sous-le-soleil-de-phuket.md',
  );
  await page.getByRole('link', { name: 'Back to library' }).first().click();
  await expect(page.getByText('No matching documents')).toBeVisible();
  await button(page, 'Clear filters').click();
  await expect(region(page, 'Continue reading')).toContainText(PHUKET);
  await expect(button(page, 'List')).toHaveAttribute('aria-pressed', 'true');
  expect(await noSideScroll(page)).toBe(true);
});

test('read, navigate, save progress, restore and reset', async ({ page }) => {
  await page.route('https://fonts.googleapis.com/**', (route) =>
    route.fulfill({ contentType: 'text/css', body: '' }),
  );
  await page.goto('/reading/malta-in-january');
  await expect(page.getByRole('table')).toBeVisible();
  await button(page, 'Reader settings').click();
  await button(page, 'Paper').click();
  await button(page, 'Night').click();
  await button(page, 'Fonts').click();
  await button(page, 'Onest').click();
  await button(page, 'Done').click();
  await button(page, 'Table of contents').click();
  await button(page, 'Advanced Vocabulary and Collocations').click();
  const progress = page.getByRole('progressbar', {
    name: 'Reading progress',
    includeHidden: true,
  });
  await expect
    .poll(async () => Number(await progress.getAttribute('value')))
    .toBeGreaterThan(0);
  await page.locator('.reader-more summary').click();
  await button(page, 'Bookmarks').click();
  await button(page, /^Bookmark this position/).click();
  await button(page, 'Close').click();
  await page.locator('.reader-more summary').click();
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
  await page.locator('.reader-more summary').click();
  await button(page, 'Bookmarks').click();
  await expect(button(page, 'Remove bookmark 1')).toBeVisible();
  await page.getByRole('dialog').getByRole('button', { name: /% ·/ }).click();
  await button(page, 'Mark as completed').click();
  await expect(button(page, 'Read again')).toBeVisible();
  await page.reload();
  await expect(button(page, 'Read again')).toBeVisible();
  await button(page, 'Mark as unread').click();
  await expect(
    page.getByRole('article').filter({ hasText: MALTA }),
  ).toContainText('Unread');
  expect(await noSideScroll(page)).toBe(true);
});

test('preview, save and scope a notebook to one document', async ({ page }) => {
  const fonts: string[] = [];
  await page.route('https://fonts.googleapis.com/**', (route) => {
    fonts.push(route.request().url());
    return route.fulfill({ contentType: 'text/css', body: '' });
  });
  await page.goto('/reading/noel-en-france-et-en-roumanie');
  const article = page.locator('article.reader-sheet');
  await expect(article).toBeVisible();
  expect(fonts).toHaveLength(0);
  await button(page, 'Reader settings').click();
  await page.getByLabel('Only this document').check();
  await button(page, 'Classic Notebook').click();
  const preview = region(page, 'Live preview').locator('.reader-sheet');
  await expect(preview).toHaveAttribute('data-paper', 'Lined');
  await expect(article).toHaveCSS('background-size', '100% 32px');
  await expect(preview).toHaveCSS('font-family', /Dancing Script/);
  await expect(preview).toContainText('Roumanie');
  await expect(preview).toHaveAttribute('data-holes', 'Right');
  await button(page, 'Paper').click();
  const holes = page.getByRole('group', { name: 'Binder holes' });
  await holes.getByRole('button', { name: 'Left' }).click();
  await expect(preview).toHaveAttribute('data-holes', 'Left');
  await expect(preview).toHaveAttribute('data-margin', 'Right');
  await holes.getByRole('button', { name: 'Off' }).click();
  await expect(article).toHaveAttribute('data-holes', 'Off');
  await expect(preview).toHaveAttribute('data-holes', 'Off');
  await button(page, 'Layout').click();
  await page
    .getByRole('group', { name: 'Red margin' })
    .getByRole('button', { name: 'Left' })
    .click();
  await button(page, 'Text').click();
  await page.getByRole('slider', { name: 'Font size' }).press('ArrowRight');
  await expect(preview).toHaveCSS('font-size', '26px');
  await page.getByRole('slider', { name: 'Line height' }).press('ArrowRight');
  await expect(article).toHaveCSS('background-size', '100% 32px');
  await button(page, 'Paper').click();
  await button(page, 'Grid').click();
  await expect(article).toHaveCSS('background-size', /^18px 18px/);
  await button(page, 'Text').click();
  await page.getByRole('slider', { name: 'Line height' }).press('End');
  await expect(article).toHaveCSS('background-size', /^18px 18px/);
  await expect(page.locator('.reader-caption')).toContainText('Custom');
  await button(page, 'Styles').click();
  await button(page, 'Save current style').click();
  await page.getByLabel('Style name').fill('Study');
  await button(page, 'Save').click();
  await button(page, 'Done').click();
  await page.reload();
  await expect(article).toHaveAttribute('data-margin', 'Left');
  await expect(article).toHaveAttribute('data-holes', 'Off');
  await expect(article).toHaveCSS('font-size', '26px');
  await expect(page.getByRole('table').first()).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
  await page.goto('/reading/malta-in-january');
  await expect(article).toHaveAttribute('data-paper', 'Auto');
  await button(page, 'Reader settings').click();
  await button(page, 'Study').click();
  await expect(preview).toHaveAttribute('data-margin', 'Left');
  await button(page, 'Rename Study').click();
  await page.getByLabel('Style name').fill('My notes');
  await button(page, 'Rename').click();
  await button(page, 'Delete My notes').click();
  await button(page, 'Delete').click();
  await expect(button(page, 'My notes')).toHaveCount(0);
  await button(page, 'Reset').click();
  await expect(preview).toHaveAttribute('data-paper', 'Auto');
  await button(page, 'Done').click();
  expect(fonts.some((url) => url.includes('Dancing+Script'))).toBe(true);
});

test('the cache survives a reload when library requests fail', async ({
  page,
}) => {
  await page.goto('/reading/le-billet-dans-le-vieux-livre');
  await expect(heading(page, TICKET)).toBeVisible();
  await page.addInitScript(() => {
    const original = window.fetch;
    window.fetch = (input, init) =>
      String(input).includes('/library/')
        ? Promise.reject(new TypeError('Offline'))
        : original(input, init);
  });
  await page.reload();
  await expect(heading(page, TICKET)).toBeVisible();
  await expect(page.getByText(/Showing a saved copy/).first()).toBeVisible();
  await page.goto('/reading/malta-in-january');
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
  await page.route('**/general/malta-in-january.md', (route) =>
    route.fulfill({
      body: '---\nid: malta-in-january\n---\n## Hello\n\n<script>alert(1)</script>\n\n[Bad](javascript:alert(1))\n\n![Example](./photo.png)',
    }),
  );
  await page.route('**/general/photo.png', (route) =>
    route.fulfill({
      contentType: 'image/svg+xml',
      body: '<svg xmlns="http://www.w3.org/2000/svg"/>',
    }),
  );
  await page.getByRole('link', { name: /Malta in January/ }).click();
  await expect(page.getByRole('img', { name: 'Example' })).toHaveAttribute(
    'src',
    /library\/general\/photo.png$/,
  );
  await expect(
    page.locator('article script,article a[href^="javascript:"]'),
  ).toHaveCount(0);
});
