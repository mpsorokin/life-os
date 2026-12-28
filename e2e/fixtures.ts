import { expect, test as base, type Page } from '@playwright/test';

export { expect, type Page };

// Any error on the page or in its console fails the test.
export const test = base.extend<{ noErrors: void }>({
  noErrors: [
    async ({ page }, use) => {
      const errors: string[] = [];
      page.on('pageerror', (error) => errors.push(error.message));
      page.on('console', (message) => {
        if (message.type() === 'error') errors.push(message.text());
      });
      await use();
      expect(errors).toEqual([]);
    },
    { auto: true },
  ],
});

// The Thursday of the built-in example, in the time zone of playwright.config.ts
export const NOW = new Date('2026-12-24T14:10:00+03:00');

export const button = (page: Page, name: string | RegExp) =>
  page.getByRole('button', { name, exact: true });
export const region = (page: Page, name: string) =>
  page.getByRole('region', { name, exact: true });
export const heading = (page: Page, name: string) =>
  page.getByRole('heading', { level: 1, name, exact: true });
export const noSideScroll = (page: Page) =>
  page.evaluate(() => document.documentElement.scrollWidth <= innerWidth);

// The Tasks card shows five rows a page. A done task moves to the end, so the
// checkbox of a day task may sit on a later page.
const tasksCard = (page: Page) =>
  page.locator('section.card').filter({
    has: page.getByRole('heading', { level: 2, name: 'Tasks', exact: true }),
  });

export async function taskCheckbox(page: Page, name: string) {
  const card = tasksCard(page);
  await expect(card.getByRole('heading', { name: 'Tasks' })).toBeVisible();
  const box = card.getByRole('checkbox', { name, exact: true });
  const previous = card.getByRole('button', { name: 'Previous page' });
  while ((await previous.count()) > 0 && (await previous.isEnabled()))
    await previous.click();
  for (let step = 0; step < 20; step++) {
    if ((await box.count()) > 0) return box;
    const next = card.getByRole('button', { name: 'Next page' });
    if ((await next.count()) === 0 || !(await next.isEnabled())) break;
    await next.click();
  }
  return box;
}

// Customize Today names the screens it stores: Save Computer, Save Phone, or both.
export const saveToday = (page: Page) =>
  region(page, 'Changes')
    .getByRole('button', {
      name: /^Save(?: Computer| Phone| Computer and Phone)?$/,
    })
    .click();

// Opens a section of the settings from any page
export async function openSettings(page: Page, section: string) {
  await button(page, 'My account').click();
  await button(page, 'Settings').click();
  await page
    .getByRole('navigation', { name: 'Settings' })
    .getByRole('button', { name: section })
    .click();
}

export async function chooseColours(page: Page, name: string) {
  await openSettings(page, 'Appearance');
  await button(page, name).click();
  await button(page, 'Save').click();
  await expect(page.getByRole('dialog')).toHaveCount(0);
}

/* The database of the app */

// Everything in one store. Undefined: the app has not made it yet.
export const rows = (page: Page, store: string) =>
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

// The plan without the format it is stored under. A text of another form stays.
function planIn(text: string | undefined) {
  try {
    const { format, plan } = JSON.parse(text ?? '') as Record<string, unknown>;
    return format === undefined ? text : JSON.stringify(plan);
  } catch {
    return text;
  }
}

// The text of the stored plan, once the last change is there
export const storedPlan = async (page: Page) => {
  await page.waitForFunction(() =>
    Object.keys(localStorage).every((key) => !key.startsWith('planner:late:')),
  );
  return planIn((await rows(page, 'plan'))[0] as string | undefined);
};

// No room in one store of the database until the page has `room`
export const fillUp = (page: Page, store = 'plan') =>
  page.evaluate((name) => {
    const put = IDBObjectStore.prototype.put;
    IDBObjectStore.prototype.put = function (value: unknown, key) {
      const request = put.call(this, value, key);
      if (this.name === name && !('room' in window))
        request.onsuccess = () => this.transaction.abort();
      return request;
    };
  }, store);

// Puts a text in its place, as if the app had left it there. A plan alone is what
// the versions before 0.25 stored. Reload after it.
export const putPlan = (page: Page, text: string) =>
  page.evaluate(
    (value) =>
      new Promise<void>((resolve, reject) => {
        const request = indexedDB.open('life-os');
        request.onerror = () => reject(new Error('No database'));
        request.onsuccess = () => {
          const work = request.result.transaction('plan', 'readwrite');
          work.objectStore('plan').put(value, 'local');
          work.oncomplete = () => {
            request.result.close();
            resolve();
          };
        };
      }),
    text,
  );
