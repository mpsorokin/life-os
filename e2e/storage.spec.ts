import { readFile } from 'node:fs/promises';
import {
  button,
  expect,
  fillUp,
  heading,
  noSideScroll,
  NOW,
  putPlan,
  rows,
  storedPlan,
  taskCheckbox,
  test,
  type Page,
} from './fixtures.ts';

// Where the plan is kept: its move into the database, the queue and several tabs
test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const KEY = 'planner:data';
const add = async (page: Page, text: string) => {
  await page.getByLabel('Quick add a task').fill(text);
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Quick add a task')).toHaveValue('');
};
const box = (page: Page, name: string) => taskCheckbox(page, name);
const old = (page: Page) => page.evaluate((k) => localStorage.getItem(k), KEY);

interface Entry {
  row: string[];
  id: string;
  at: number;
}
const queue = async (page: Page) => (await rows(page, 'queue')) as Entry[];

// Leaves the browser as version 0.16 did: a plan in localStorage, no database
async function oldVersion(page: Page): Promise<string> {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await (await box(page, 'Dentist')).click();
  await expect.poll(() => storedPlan(page)).toContain('"done":true');
  const text = (await storedPlan(page)) ?? '';
  await page.goto('/icon.svg'); // a page of the same site without the app
  await page.evaluate(
    ([key, value]) =>
      new Promise<void>((resolve, reject) => {
        localStorage.clear();
        localStorage.setItem(key, value);
        const request = indexedDB.deleteDatabase('life-os');
        request.onsuccess = () => resolve();
        request.onerror = () => reject(new Error('Not deleted'));
      }),
    [KEY, text] as const,
  );
  return text;
}

test('the plan moves into the database, the old copy stays for a day', async ({
  page,
}) => {
  const text = await oldVersion(page);
  await page.goto('/');
  await expect(await box(page, 'Dentist')).toBeChecked();
  expect(await storedPlan(page)).toBe(text);
  expect(await old(page)).toBe(text);
  expect(await queue(page)).toEqual([]); // a move is no change

  await page.reload();
  expect(await old(page)).toBe(text);
  await page.clock.setFixedTime(new Date(NOW.getTime() + 25 * 60 * 60_000));
  await page.reload();
  await expect(heading(page, 'Good afternoon')).toBeVisible();
  expect(await old(page)).toBeNull();
  expect(await rows(page, 'copies')).toEqual([]);
  expect(await storedPlan(page)).toBe(text);
});

test('what an older version adds after the move is not lost', async ({
  page,
}) => {
  const text = await oldVersion(page);
  await page.goto('/');
  await add(page, 'Bread today 17:00');
  await expect.poll(() => storedPlan(page)).toContain('Bread');
  await page.evaluate(([key, value]) => localStorage.setItem(key, value), [
    KEY,
    text.replace('"Dentist"', '"Dentist and X-ray"'),
  ] as const);
  for (let i = 0; i < 2; i++) {
    await page.reload();
    await expect(await box(page, 'Dentist and X-ray')).toBeChecked();
    await expect(await box(page, 'Bread')).toBeVisible();
  }
});

test('a plan that cannot be read is kept, in either store', async ({
  page,
}) => {
  await oldVersion(page);
  await page.evaluate((key) => localStorage.setItem(key, '{"tasks":['), KEY);
  await page.goto('/');
  await expect(heading(page, 'The planner cannot be read')).toBeVisible();
  expect(await storedPlan(page)).toBeUndefined();
  expect(await old(page)).toBe('{"tasks":[');
  await button(page, 'Start over without it').click();
  await button(page, 'Delete it and start over').click();
  await expect(page.getByText('Demo data', { exact: true })).toBeVisible();
  expect(await old(page)).toBeNull();

  for (const damaged of ['{"tasks":[', '{"plan":[]}']) {
    await page.goto('/');
    await putPlan(page, damaged);
    await page.reload();
    await expect(heading(page, 'The planner cannot be read')).toBeVisible();
    await expect(page.getByLabel('Quick add a task')).toHaveCount(0);
    const started = page.waitForEvent('download');
    await button(page, 'Download the data as it is').click();
    const file = await started;
    const text = await readFile(await file.path(), 'utf8');
    expect((JSON.parse(text) as { data: string }).data).toBe(damaged);
    expect(await storedPlan(page)).toBe(damaged);
    expect(await noSideScroll(page)).toBe(true);
    await button(page, 'Start over without it').click();
    await button(page, 'Delete it and start over').click();
    await expect(page.getByText('Demo data', { exact: true })).toBeVisible();
    expect(await storedPlan(page)).toBeUndefined();
  }
});

test('without a database the plan works as before', async ({ page }) => {
  await page.addInitScript(() => {
    IDBFactory.prototype.open = () => {
      throw new Error('blocked');
    };
  });
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await page.reload();
  await expect(await box(page, 'Dentist')).toBeVisible();
  expect(await old(page)).toContain('Dentist');

  // The plan was moved before, so it is not gone and must not look like that.
  await page.evaluate(() => localStorage.setItem('planner:planMoved', 'true'));
  await page.reload();
  await expect(heading(page, 'The planner did not open')).toBeVisible();
  await expect(button(page, 'Reload')).toBeVisible();
  expect(await noSideScroll(page)).toBe(true);
});

test('an answer that comes late still opens the plan', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await expect.poll(() => storedPlan(page)).toContain('Dentist');
  // As Safari does at times: the database keeps silent until something wakes it.
  await page.addInitScript(() => {
    const open = IDBFactory.prototype.open;
    IDBFactory.prototype.open = function (name, version) {
      const request = open.call(this, name, version);
      let ready: (() => void) | null = null;
      Object.defineProperty(request, 'onsuccess', {
        set: (listener: () => void) => (ready = listener),
      });
      request.addEventListener('success', () => {
        Object.assign(window, { wake: () => ready?.call(request) });
      });
      return request;
    };
  });
  await page.reload();
  await expect(heading(page, 'The planner did not open')).toBeVisible({
    timeout: 10_000,
  });
  await page.evaluate(() => (window as unknown as { wake: () => void }).wake());
  await expect(await box(page, 'Dentist')).toBeVisible();
});

test('a change and its place in the queue are stored together', async ({
  page,
}) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await (await box(page, 'Dentist')).click();
  await expect.poll(() => storedPlan(page)).toContain('"done":true');
  const entries = await queue(page);
  expect(entries).toHaveLength(1); // two changes of one row
  // Only which row it is: the plan says what is in it.
  expect(Object.keys(entries[0] ?? {}).sort()).toEqual(['at', 'id', 'row']);
  expect(entries[0]?.row[0]).toBe('tasks');

  await page
    .getByRole('button', { name: /^Dentist/ })
    .first()
    .click();
  await button(page, 'Delete').click();
  await expect.poll(() => storedPlan(page)).not.toContain('Dentist');
  const [removed] = await queue(page);
  expect(removed?.row).toEqual(entries[0]?.row);
  expect(removed?.id).not.toBe(entries[0]?.id); // a change of its own
  // The made-up entries are never sent.
  await page.getByText('Demo data', { exact: true }).click();
  await button(page, 'Start fresh').click();
  await expect.poll(() => storedPlan(page)).toContain('"example":false');
  const ids = (await queue(page))
    .filter(({ row }) => row[0] === 'tasks')
    .map(({ row }) => row[1]);
  expect(ids).toEqual([entries[0]?.row[1]]);

  // If the queue has no room, the plan does not change either.
  const before = await storedPlan(page);
  await fillUp(page, 'queue');
  await add(page, 'Bread today 17:00');
  await expect(page.getByRole('alert')).toContainText('only in this tab');
  expect(await storedPlan(page)).toBe(before);
});

test('a change and its history are stored together', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await expect.poll(() => storedPlan(page)).toContain('Dentist');
  expect(await rows(page, 'history')).toHaveLength(1);

  const before = await storedPlan(page);
  await fillUp(page, 'history');
  await add(page, 'Bread today 17:00');
  await expect(page.getByRole('alert')).toContainText('only in this tab');
  expect(await storedPlan(page)).toBe(before);
  expect(await rows(page, 'history')).toHaveLength(1);

  // Once there is room, both come with the next change.
  await page.evaluate(() => Object.assign(window, { room: true }));
  await add(page, 'Milk today 18:00');
  await expect.poll(() => storedPlan(page)).toContain('Milk');
  expect(await storedPlan(page)).toContain('Bread');
  expect(await rows(page, 'history')).toHaveLength(3);
});

test('two tabs keep the changes of both', async ({ page, context }) => {
  await page.goto('/');
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('/');
  await add(page, 'Task A today');
  await expect(await box(other, 'Task A')).toBeVisible();
  await Promise.all([add(page, 'Task B today'), add(other, 'Task C today')]);
  for (const tab of [page, other])
    for (const name of ['Task A', 'Task B', 'Task C'])
      await expect(await box(tab, name)).toBeVisible();
  const text = await storedPlan(page);
  for (const name of ['Task A', 'Task B', 'Task C'])
    expect(text).toContain(name);
});

test('a change made just before a reload is there', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await page.reload(); // at once, without waiting for the database
  await expect(await box(page, 'Dentist')).toBeVisible();
  await expect.poll(async () => (await rows(page, 'history')).length).toBe(1); // and what the history says of it
  // A plan of a newer shape is not written over by the last page either.
  await putPlan(page, '{"plan":[]}');
  await page.reload();
  await expect(heading(page, 'The planner cannot be read')).toBeVisible();
});
