import { readFile } from 'node:fs/promises';
import {
  button,
  expect,
  heading,
  noSideScroll,
  NOW,
  openSettings,
  test,
  type Page,
} from './fixtures.ts';

test.beforeEach(async ({ page }) => {
  await page.clock.setFixedTime(NOW);
});

const DATA = 'Data and backup';

const values = (page: Page) =>
  page.evaluate(() =>
    Object.fromEntries(
      Object.entries(localStorage).filter(([key]) =>
        key.startsWith('planner:'),
      ),
    ),
  );
const stored = async (page: Page, key: string) =>
  (await values(page))[`planner:${key}`];

interface Change {
  id: string;
  where: string;
  undoes?: string;
  events: { kind: string; to?: unknown }[];
}
// Everything in one store of the database, in the order it was made
const rows = (page: Page, store: string) =>
  page.evaluate(
    (name) =>
      new Promise<unknown[]>((resolve, reject) => {
        const request = indexedDB.open('life-os');
        request.onerror = () => reject(new Error('No database'));
        request.onsuccess = () => {
          const all = request.result
            .transaction(name)
            .objectStore(name)
            .getAll();
          all.onsuccess = () => {
            request.result.close();
            resolve(all.result);
          };
        };
      }),
    store,
  );
const history = async (page: Page) => (await rows(page, 'history')) as Change[];

async function download(page: Page, name: string) {
  const started = page.waitForEvent('download');
  await button(page, name).click();
  const file = await started;
  return {
    name: file.suggestedFilename(),
    text: await readFile(await file.path(), 'utf8'),
  };
}
const choose = (page: Page, text: string) =>
  page.getByLabel('Backup file').setInputFiles({
    name: 'copy.json',
    mimeType: 'application/json',
    buffer: Buffer.from(text),
  });
const add = async (page: Page, text: string) => {
  await page.getByLabel('Quick add a task').fill(text);
  await page.keyboard.press('Enter');
  await expect(page.getByLabel('Quick add a task')).toHaveValue('');
};

test('a backup restores everything in an empty browser', async ({
  page,
  browser,
}) => {
  await page.goto('/');
  await add(page, 'Stand-up every mon 10:00');
  await add(page, 'Dentist today 16:00');
  await page.getByRole('checkbox', { name: 'Dentist' }).click();
  await openSettings(page, 'My profile');
  await page.getByLabel('Name', { exact: true }).fill('Alex');
  await button(page, 'Save').click();
  await openSettings(page, DATA);
  const { name, text } = await download(page, 'Export all data');
  expect(name).toBe('life-os-2026-12-24-1410.json');
  await expect(page.getByText('download started on 24 December')).toBeVisible();
  const before = await values(page);
  const changes = await history(page);
  expect(changes).toHaveLength(3);

  const context = await browser.newContext({ serviceWorkers: 'block' });
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('/');
  await openSettings(other, DATA);
  await choose(other, text);
  const dialog = other.getByRole('dialog', { name: 'Restore the planner' });
  await expect(dialog).toContainText('24 December 2026, 14:10');
  await expect(dialog).toContainText('the profile');
  await expect(dialog.getByRole('row', { name: /^Repeating/ })).toBeVisible();
  expect(await noSideScroll(other)).toBe(true);
  await button(other, 'Replace the planner').click();
  await expect(other.getByRole('dialog')).toHaveCount(0);
  await expect(heading(other, 'Good afternoon, Alex')).toBeVisible();
  await expect(other.getByRole('checkbox', { name: 'Dentist' })).toBeChecked();

  const after = await values(other);
  for (const key of ['data', 'profile'])
    expect(JSON.parse(after[`planner:${key}`] ?? '')).toEqual(
      JSON.parse(before[`planner:${key}`] ?? ''),
    );
  expect(after['planner:restoring']).toBeUndefined();
  expect(await history(other)).toEqual(changes);

  // What was there before can be brought back.
  await openSettings(other, DATA);
  await button(other, 'Bring it back').click();
  await expect(heading(other, 'Good afternoon')).toBeVisible();
  expect(await stored(other, 'data')).toBeUndefined();
  expect(await history(other)).toEqual([]);
  await context.close();
});

test('a wrong file changes nothing', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await openSettings(page, DATA);
  const { text } = await download(page, 'Export all data');
  const before = await values(page);
  const alert = page.getByRole('alert');
  await choose(page, text.slice(0, -50));
  await expect(alert).toContainText('cut short');
  await choose(page, text.replace('"format":2', '"format":3'));
  await expect(alert).toContainText('newer version');
  await choose(page, text.replaceAll('"date":"2026-12-24"', '"date":"soon"'));
  await expect(alert).toContainText('has a wrong “date”');
  expect(await values(page)).toEqual(before);

  // No room for the new data: the old one stays.
  await choose(page, text);
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'planner:look') throw new Error('quota');
      write.call(this, key, value);
    };
  });
  await button(page, 'Replace the planner').click();
  await expect(alert).toContainText('Nothing has changed');
  expect(await values(page)).toEqual(before);
  expect(await history(page)).toHaveLength(1);
});

test('changes that do not fit are announced until they do', async ({
  page,
}) => {
  await page.goto('/');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (!('room' in window)) throw new Error('quota');
      write.call(this, key, value);
    };
  });
  await add(page, 'Dentist today 16:00');
  const notice = page.getByRole('alert');
  await expect(notice).toContainText('only in this tab');
  await page.getByRole('link', { name: 'Goals' }).click();
  await expect(notice).toBeVisible();
  const { text } = await download(page, 'Export now');
  expect(text).toContain('Dentist');
  await page.evaluate(() => Object.assign(window, { room: true }));
  await add(page, 'Parcel today 17:00');
  await expect(notice).toHaveCount(0);
  expect(await stored(page, 'data')).toContain('Dentist');
});

test('data that cannot be read is not written over', async ({ page }) => {
  for (const damaged of ['{"tasks":[', '{"plan":[]}']) {
    await page.goto('/');
    await page.evaluate(
      (text) => localStorage.setItem('planner:data', text),
      damaged,
    );
    await page.reload();
    await expect(heading(page, 'The planner cannot be read')).toBeVisible();
    await expect(page.getByLabel('Quick add a task')).toHaveCount(0);
    const { text } = await download(page, 'Download the data as it is');
    expect((JSON.parse(text) as { data: string }).data).toBe(damaged);
    expect(await stored(page, 'data')).toBe(damaged);
    expect(await noSideScroll(page)).toBe(true);
    await button(page, 'Start over without it').click();
    await button(page, 'Delete it and start over').click();
    await expect(page.getByText('This is an example')).toBeVisible();
    expect(await stored(page, 'data')).toBeUndefined();
  }
});

test('a restore cut short is finished at the next start', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await expect.poll(async () => (await history(page)).length).toBe(1);
  await page.evaluate(
    () =>
      new Promise<void>((resolve) => {
        const data = (localStorage.getItem('planner:data') ?? '').replace(
          'Dentist',
          'Restored',
        );
        localStorage.setItem('planner:restoring', 'true');
        localStorage.setItem('planner:accent', '"pine"');
        const request = indexedDB.open('life-os');
        request.onsuccess = () => {
          const work = request.result.transaction('copies', 'readwrite');
          const values = { data, accent: '"ocean"' };
          work
            .objectStore('copies')
            .put({ at: 1, values, history: [] }, 'next');
          work.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
  );
  await page.reload();
  await expect(page.getByRole('checkbox', { name: 'Restored' })).toBeVisible();
  expect(await stored(page, 'accent')).toBe('"ocean"');
  expect(await stored(page, 'restoring')).toBeUndefined();
  expect(await history(page)).toEqual([]);
});

test('a running timer goes on or stops where the copy was made', async ({
  page,
}) => {
  await page.goto('/');
  await button(page, 'Start focus').click();
  await openSettings(page, DATA);
  const { text } = await download(page, 'Export all data');
  await page.clock.setFixedTime(new Date(NOW.getTime() + 10 * 60_000));
  await choose(page, text);
  await expect(page.getByRole('row', { name: /timer/ })).toContainText(
    'Focus, 25 min',
  );
  await button(page, 'Keep it running').click();
  await button(page, 'Replace the planner').click();
  await expect(page.getByRole('timer')).toHaveText('15:00');
  await openSettings(page, DATA);
  await choose(page, text);
  await button(page, 'Replace the planner').click();
  await expect(page.getByRole('timer')).toHaveText('25:00');
});

test('the history: done twice is one result, an undo is known', async ({
  page,
}) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  const check = page.getByRole('checkbox', { name: 'Dentist' });
  await check.click();
  await check.click();
  await page.clock.setFixedTime(new Date(NOW.getTime() + 20 * 60_000));
  await check.click();
  await expect(check).toBeChecked();
  await openSettings(page, DATA);
  const { name, text } = await download(page, 'Tasks');
  expect(name).toBe('life-os-tasks-2026-12-24-1430.csv');
  const lines = text.split('\r\n').filter((line) => line.includes('Dentist'));
  expect(lines).toHaveLength(1);
  expect(lines[0]).toMatch(/,Done,60,2026-12-24 14:30$/);
  await button(page, 'Close').click();

  await page
    .getByRole('button', { name: /^Dentist/ })
    .first()
    .click();
  await button(page, 'Delete').click();
  await button(page, 'Undo').click();
  await expect.poll(async () => (await history(page)).length).toBe(6);
  const changes = await history(page);
  const undo = changes.find(({ undoes }) => undoes);
  const removal = changes.find(({ id }) => id === undo?.undoes);
  expect(removal?.events[0]?.kind).toBe('removed');
  expect(undo?.events[0]?.kind).toBe('added');
});

test('everything can be deleted, after a warning', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await openSettings(page, DATA);
  await button(page, 'Delete all local data').click();
  const dialog = page.getByRole('dialog', { name: 'Delete all local data' });
  await expect(dialog).toContainText('the history of changes');
  await expect(button(page, 'Cancel')).toBeFocused();
  await button(page, 'Cancel').click();
  expect(await stored(page, 'data')).toContain('Dentist');
  await button(page, 'Delete all local data').click();
  await button(page, 'Delete everything').click();
  await expect(page.getByText('This is an example')).toBeVisible();
  await expect(page.getByText('Dentist')).toHaveCount(0);
  expect(await values(page)).toEqual({});
  await expect.poll(async () => (await history(page)).length).toBe(0);
  expect(await rows(page, 'copies')).toEqual([]);
});

test('a change in another tab does not push out what was not stored', async ({
  page,
  context,
}) => {
  await page.goto('/');
  const other = await context.newPage();
  await other.clock.setFixedTime(NOW);
  await other.goto('/');
  await page.evaluate(() => {
    const write = Storage.prototype.setItem;
    Storage.prototype.setItem = function (key, value) {
      if (key === 'planner:data' && !('room' in window))
        throw new Error('quota');
      write.call(this, key, value);
    };
  });
  await add(page, 'Task A today');
  const notice = page.getByRole('alert');
  await expect(notice).toContainText('only in this tab');
  await add(other, 'Task B today');
  await expect(notice).toContainText('two versions');
  expect(await noSideScroll(page)).toBe(true);
  await expect(page.getByRole('checkbox', { name: 'Task A' })).toBeVisible();
  await expect(other.getByRole('checkbox', { name: 'Task B' })).toBeVisible();

  const mine = await download(page, 'Export this tab');
  expect(mine.text).toContain('Task A');
  expect(mine.text).not.toContain('Task B');
  const theirs = await download(page, 'Export the other tab');
  expect(theirs.name).toBe('life-os-other-tab-2026-12-24-1410.json');
  expect(theirs.text).toContain('Task B');
  expect(theirs.text).not.toContain('Task A');

  // There is room again, but the choice is still the user's.
  await button(page, 'Go on with this tab').click();
  await expect(notice).toContainText('Nothing has changed');
  await page.evaluate(() => Object.assign(window, { room: true }));
  await add(page, 'Task C today');
  expect(await stored(page, 'data')).not.toContain('Task C');
  await button(page, 'Go on with this tab').click();
  await expect(notice).toHaveCount(0);
  const data = await stored(page, 'data');
  expect(data).toContain('Task A');
  expect(data).toContain('Task C');
  expect(data).not.toContain('Task B');
  await expect(other.getByRole('checkbox', { name: 'Task A' })).toBeVisible();
});

test('a copy with a damaged part replaces nothing', async ({ page }) => {
  await page.goto('/');
  await add(page, 'Dentist today 16:00');
  await openSettings(page, DATA);
  const { text } = await download(page, 'Export all data');
  const before = await values(page);
  const alert = page.getByRole('alert');
  const id = 'same';
  for (const [part, value] of [
    ['goals', {}],
    ['notes', []],
    ['priorities', { '2026-12-21': [id, id, id, id] }],
  ] as const) {
    const copy = JSON.parse(text) as { planner: Record<string, unknown> };
    copy.planner[part] = value;
    await choose(page, JSON.stringify(copy));
    await expect(alert).toContainText(`“${part}”`);
    await expect(alert).toContainText('Nothing has changed');
    await expect(button(page, 'Replace the planner')).toHaveCount(0);
  }
  expect(await values(page)).toEqual(before);
  expect(await history(page)).toHaveLength(1);
  expect(await rows(page, 'copies')).toEqual([]);
});

test('a database of the first version keeps its history', async ({ page }) => {
  // A page of the same site without the app: the old database has to be there first.
  await page.goto('/icon.svg');
  await page.evaluate(
    () =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('life-os', 1);
        request.onupgradeneeded = () => {
          request.result.createObjectStore('history', { keyPath: 'id' }).add({
            id: 'old',
            at: 1,
            day: '2026-12-01',
            where: '',
            events: [
              { kind: 'removed', task: 'x', title: 'Old one', dir: 'life' },
            ],
          });
          request.result.createObjectStore('copies');
        };
        request.onerror = () => reject(new Error('The database did not open'));
        request.onsuccess = () => {
          request.result.close();
          resolve();
        };
      }),
  );
  await page.goto('/');
  await page.getByLabel('Quick add a task').fill('Buy milk today');
  await page.keyboard.press('Enter');
  await expect.poll(async () => (await history(page)).length).toBe(2);
  expect((await history(page)).map(({ id }) => id)).toContain('old');
});
